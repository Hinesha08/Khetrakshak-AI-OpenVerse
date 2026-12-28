"""Khetrakshak AI — MobileNetV2 Transfer-Learning Training & Evaluation Pipeline.

Designed for Google Colab (GPU runtime) or any local Python environment with
TensorFlow >= 2.17, scikit-learn, numpy, and Pillow.

Features:
1. Scans a verified PlantVillage directory and filters strictly to Tomato, Potato,
   and Apple class folders actually present on disk.
2. Computes SHA-256 hashes per image to detect and remove exact duplicates BEFORE
   splitting, preventing train/val/test data leakage.
3. Prints full class distribution summary and creates deterministic stratified
   70% train / 15% val / 15% test splits.
4. Builds a MobileNetV2 transfer-learning classifier with augmentation, Stage-1
   head training, and Stage-2 controlled fine-tuning of upper layers.
5. Evaluates strictly on the held-out test split (and an optional independent
   external farm-photo directory via `--external_val_dir`):
   - Confusion matrix
   - Per-class precision, recall, F1
   - Macro F1 score
   - Confidence threshold sweep to help pick CONFIDENCE_THRESHOLD honestly
6. Exports:
   - `khetrakshak_mobilenetv2.keras`
   - `class_labels.json` (exact class order + model_version)
   - `training_history.json`
   - `evaluation_report.json`
   - `confusion_matrix.png`

IMPORTANT: PlantVillage photos are mostly single leaves on uniform laboratory
backgrounds. Strong test scores on PlantVillage do NOT guarantee identical
accuracy on real farm photographs with glare, shadows, or crowded canopies.
Always validate with independent field photos before production deployment.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import random
from collections import Counter, defaultdict
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from sklearn.metrics import classification_report, confusion_matrix, f1_score
from sklearn.model_selection import train_test_split
from sklearn.utils.class_weight import compute_class_weight

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
TARGET_PREFIXES = ("Tomato___", "Potato___", "Apple___")


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def discover_and_deduplicate(dataset_dir: Path) -> Tuple[List[Path], List[int], List[str], Dict[str, int]]:
    if not dataset_dir.exists():
        raise FileNotFoundError(f"Dataset directory does not exist: {dataset_dir}")

    class_dirs = sorted(
        d for d in dataset_dir.iterdir()
        if d.is_dir() and d.name.startswith(TARGET_PREFIXES)
    )
    if not class_dirs:
        raise ValueError(
            f"No Tomato___*, Potato___*, or Apple___* folders found under {dataset_dir}. "
            "Verify your PlantVillage directory structure."
        )

    class_names = [d.name for d in class_dirs]
    seen_hashes: set[str] = set()
    duplicates_removed = 0
    file_paths: List[Path] = []
    labels: List[int] = []
    per_class_counts: Dict[str, int] = {}

    for class_idx, class_dir in enumerate(class_dirs):
        kept = 0
        for img_path in sorted(class_dir.rglob("*")):
            if not img_path.is_file() or img_path.suffix.lower() not in ALLOWED_EXTENSIONS:
                continue
            file_hash = sha256_file(img_path)
            if file_hash in seen_hashes:
                duplicates_removed += 1
                continue
            seen_hashes.add(file_hash)
            file_paths.append(img_path)
            labels.append(class_idx)
            kept += 1
        per_class_counts[class_dir.name] = kept

    print(f"Discovered {len(class_names)} verified classes across {len(file_paths)} unique images.")
    print(f"Exact duplicate images removed before splitting: {duplicates_removed}")
    for cls, count in per_class_counts.items():
        print(f"  - {cls}: {count}")
    if any(c < 20 for c in per_class_counts.values()):
        print("WARNING: One or more classes have fewer than 20 images; split metrics may be noisy.")

    return file_paths, labels, class_names, per_class_counts


def make_dataset(paths: List[Path], labels: List[int], img_size: int, batch_size: int, training: bool, tf_mod):
    path_strs = [str(p) for p in paths]
    ds = tf_mod.data.Dataset.from_tensor_slices((path_strs, labels))

    if training:
        ds = ds.shuffle(buffer_size=len(path_strs), seed=42, reshuffle_each_iteration=True)

    def _load(path_str, label):
        raw = tf_mod.io.read_file(path_str)
        img = tf_mod.image.decode_image(raw, channels=3, expand_animations=False)
        img.set_shape([None, None, 3])
        img = tf_mod.image.resize(img, [img_size, img_size], method="bilinear")
        img = tf_mod.cast(img, tf_mod.float32)
        return img, label

    ds = ds.map(_load, num_parallel_calls=tf_mod.data.AUTOTUNE)
    ds = ds.batch(batch_size).prefetch(tf_mod.data.AUTOTUNE)
    return ds


def build_model(num_classes: int, img_size: int, tf_mod):
    data_augmentation = tf_mod.keras.Sequential(
        [
            tf_mod.keras.layers.RandomFlip("horizontal"),
            tf_mod.keras.layers.RandomRotation(0.08),
            tf_mod.keras.layers.RandomZoom(0.10),
            tf_mod.keras.layers.RandomContrast(0.12),
            tf_mod.keras.layers.RandomBrightness(0.12),
        ],
        name="field_augmentation",
    )

    inputs = tf_mod.keras.Input(shape=(img_size, img_size, 3), name="rgb_image")
    x = data_augmentation(inputs)
    x = tf_mod.keras.applications.mobilenet_v2.preprocess_input(x)

    base_model = tf_mod.keras.applications.MobileNetV2(
        input_shape=(img_size, img_size, 3),
        include_top=False,
        weights="imagenet",
    )
    base_model.trainable = False

    x = base_model(x, training=False)
    x = tf_mod.keras.layers.GlobalAveragePooling2D()(x)
    x = tf_mod.keras.layers.Dropout(0.30)(x)
    outputs = tf_mod.keras.layers.Dense(num_classes, activation="softmax", name="class_probs")(x)

    model = tf_mod.keras.Model(inputs, outputs, name="khetrakshak_mobilenetv2")
    return model, base_model


def compute_threshold_sweep(y_true: np.ndarray, probs: np.ndarray) -> List[Dict[str, float]]:
    preds = np.argmax(probs, axis=1)
    confs = np.max(probs, axis=1)
    rows: List[Dict[str, float]] = []
    for threshold in [0.50, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90]:
        mask = confs >= threshold
        coverage = float(np.mean(mask))
        selective_acc = float(np.mean(preds[mask] == y_true[mask])) if np.any(mask) else 0.0
        rows.append(
            {
                "threshold": threshold,
                "coverage": round(coverage, 4),
                "selective_accuracy": round(selective_acc, 4),
            }
        )
    return rows


def evaluate_split(
    model,
    ds,
    y_true: List[int],
    class_names: List[str],
    split_name: str,
) -> Dict:
    probs = model.predict(ds, verbose=0)
    y_true_arr = np.asarray(y_true)
    y_pred_arr = np.argmax(probs, axis=1)

    report = classification_report(
        y_true_arr,
        y_pred_arr,
        labels=list(range(len(class_names))),
        target_names=class_names,
        output_dict=True,
        zero_division=0,
    )
    macro_f1 = float(f1_score(y_true_arr, y_pred_arr, average="macro", zero_division=0))
    cm = confusion_matrix(y_true_arr, y_pred_arr, labels=list(range(len(class_names))))
    sweep = compute_threshold_sweep(y_true_arr, probs)

    print(f"\n=== Evaluation: {split_name} ===")
    print(f"Macro F1: {macro_f1:.4f}")
    print(classification_report(
        y_true_arr,
        y_pred_arr,
        labels=list(range(len(class_names))),
        target_names=class_names,
        zero_division=0,
    ))

    return {
        "split": split_name,
        "num_samples": len(y_true),
        "macro_f1": round(macro_f1, 4),
        "accuracy": round(float(np.mean(y_true_arr == y_pred_arr)), 4),
        "per_class": {
            cls: {
                "precision": round(float(report[cls]["precision"]), 4),
                "recall": round(float(report[cls]["recall"]), 4),
                "f1": round(float(report[cls]["f1-score"]), 4),
                "support": int(report[cls]["support"]),
            }
            for cls in class_names
        },
        "confusion_matrix": cm.tolist(),
        "confidence_threshold_sweep": sweep,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Train Khetrakshak MobileNetV2 on PlantVillage subset.")
    parser.add_argument("--dataset_dir", type=Path, required=True, help="Path to PlantVillage root directory")
    parser.add_argument("--output_dir", type=Path, default=Path("./artifacts"), help="Where to save exported artifacts")
    parser.add_argument("--external_val_dir", type=Path, default=None, help="Optional independent real-field validation folder")
    parser.add_argument("--model_version", type=str, default="mobilenetv2-pv-v1.0.0")
    parser.add_argument("--img_size", type=int, default=224)
    parser.add_argument("--batch_size", type=int, default=32)
    parser.add_argument("--epochs_head", type=int, default=8)
    parser.add_argument("--epochs_finetune", type=int, default=12)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    import tensorflow as tf

    random.seed(args.seed)
    np.random.seed(args.seed)
    tf.keras.utils.set_random_seed(args.seed)

    args.output_dir.mkdir(parents=True, exist_ok=True)
    paths, labels, class_names, class_counts = discover_and_deduplicate(args.dataset_dir)

    # Stratified 70% train / 15% val / 15% test split
    train_paths, temp_paths, train_labels, temp_labels = train_test_split(
        paths, labels, test_size=0.30, random_state=args.seed, stratify=labels
    )
    val_paths, test_paths, val_labels, test_labels = train_test_split(
        temp_paths, temp_labels, test_size=0.50, random_state=args.seed, stratify=temp_labels
    )

    print(f"Split sizes -> train: {len(train_paths)}, val: {len(val_paths)}, test: {len(test_paths)}")

    weights = compute_class_weight(
        class_weight="balanced",
        classes=np.arange(len(class_names)),
        y=np.asarray(train_labels),
    )
    class_weight_map = {idx: float(w) for idx, w in enumerate(weights)}

    train_ds = make_dataset(train_paths, train_labels, args.img_size, args.batch_size, True, tf)
    val_ds = make_dataset(val_paths, val_labels, args.img_size, args.batch_size, False, tf)
    test_ds = make_dataset(test_paths, test_labels, args.img_size, args.batch_size, False, tf)

    model, base_model = build_model(len(class_names), args.img_size, tf)

    callbacks = [
        tf.keras.callbacks.EarlyStopping(monitor="val_loss", patience=4, restore_best_weights=True),
        tf.keras.callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=2, min_lr=1e-6),
    ]

    # Stage 1: Train classification head
    print("\n--- Stage 1: Transfer-learning head training ---")
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    hist1 = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=args.epochs_head,
        class_weight=class_weight_map,
        callbacks=callbacks,
    )

    # Stage 2: Fine-tune upper layers of MobileNetV2
    print("\n--- Stage 2: Fine-tuning upper MobileNetV2 blocks ---")
    base_model.trainable = True
    fine_tune_from = max(0, len(base_model.layers) - 35)
    for layer in base_model.layers[:fine_tune_from]:
        layer.trainable = False
    for layer in base_model.layers:
        if isinstance(layer, tf.keras.layers.BatchNormalization):
            layer.trainable = False

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=5e-5),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    hist2 = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=args.epochs_finetune,
        class_weight=class_weight_map,
        callbacks=callbacks,
    )

    # Save real trained model + exact label mapping
    model_path = args.output_dir / "khetrakshak_mobilenetv2.keras"
    labels_path = args.output_dir / "class_labels.json"
    model.save(model_path)

    labels_payload = {
        "model_version": args.model_version,
        "image_size": args.img_size,
        "labels": class_names,
        "source_dataset": str(args.dataset_dir.name),
    }
    labels_path.write_text(json.dumps(labels_payload, indent=2), encoding="utf-8")

    # Save training history
    combined_history: Dict[str, List[float]] = defaultdict(list)
    for hist in (hist1, hist2):
        for k, vals in hist.history.items():
            combined_history[k].extend([round(float(v), 5) for v in vals])
    (args.output_dir / "training_history.json").write_text(
        json.dumps(dict(combined_history), indent=2), encoding="utf-8"
    )

    # Held-out PlantVillage test evaluation
    evaluation: Dict = {
        "model_version": args.model_version,
        "class_distribution": class_counts,
        "split_sizes": {
            "train": len(train_paths),
            "validation": len(val_paths),
            "test": len(test_paths),
        },
        "test_evaluation": evaluate_split(model, test_ds, test_labels, class_names, "plantvillage_test"),
        "real_world_warning": (
            "PlantVillage images contain controlled laboratory backgrounds. "
            "Always measure performance on independent real farm images before claiming field readiness."
        ),
    }

    # Optional independent external validation
    if args.external_val_dir and args.external_val_dir.exists():
        ext_paths: List[Path] = []
        ext_labels: List[int] = []
        label_to_idx = {name: i for i, name in enumerate(class_names)}
        for d in sorted(args.external_val_dir.iterdir()):
            if d.is_dir() and d.name in label_to_idx:
                for p in sorted(d.rglob("*")):
                    if p.is_file() and p.suffix.lower() in ALLOWED_EXTENSIONS:
                        ext_paths.append(p)
                        ext_labels.append(label_to_idx[d.name])
        if ext_paths:
            ext_ds = make_dataset(ext_paths, ext_labels, args.img_size, args.batch_size, False, tf)
            evaluation["external_field_validation"] = evaluate_split(
                model, ext_ds, ext_labels, class_names, "external_field_validation"
            )
            print("External validation counts:", dict(Counter(ext_labels)))

    (args.output_dir / "evaluation_report.json").write_text(
        json.dumps(evaluation, indent=2), encoding="utf-8"
    )

    # Optional confusion matrix plot
    try:
        import matplotlib.pyplot as plt

        cm = np.asarray(evaluation["test_evaluation"]["confusion_matrix"])
        fig, ax = plt.subplots(figsize=(max(8, len(class_names) * 0.7), max(7, len(class_names) * 0.6)))
        im = ax.imshow(cm, cmap="Greens")
        fig.colorbar(im, ax=ax)
        ax.set_xticks(range(len(class_names)))
        ax.set_yticks(range(len(class_names)))
        ax.set_xticklabels(class_names, rotation=45, ha="right", fontsize=8)
        ax.set_yticklabels(class_names, fontsize=8)
        ax.set_xlabel("Predicted")
        ax.set_ylabel("True")
        ax.set_title(f"Khetrakshak MobileNetV2 Confusion Matrix ({args.model_version})")
        plt.tight_layout()
        fig.savefig(args.output_dir / "confusion_matrix.png", dpi=160)
        plt.close(fig)
    except ImportError:
        print("matplotlib not installed; skipping confusion_matrix.png.")

    print(f"\nSaved artifacts to {args.output_dir.resolve()}")
    print(f"  - {model_path.name}")
    print(f"  - {labels_path.name}")
    print("  - training_history.json")
    print("  - evaluation_report.json")


if __name__ == "__main__":
    main()
