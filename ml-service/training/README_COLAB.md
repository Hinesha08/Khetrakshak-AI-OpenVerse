# Google Colab Training Guide — Khetrakshak AI MobileNetV2

This script trains a real TensorFlow/Keras **MobileNetV2** classifier on the verified **PlantVillage** dataset (filtered strictly to **Tomato**, **Potato**, and **Apple** classes actually present in the folder you download).

## 1. Setup in Google Colab
1. Open a new Colab notebook and enable **Runtime → Change runtime type → T4 GPU**.
2. Upload `ml-service/training/train_mobilenetv2.py` (or clone your repository).
3. Install dependencies:
   ```bash
   !pip install -q tensorflow>=2.17 scikit-learn matplotlib pillow numpy
   ```

## 2. Prepare Verified PlantVillage Data
Obtain the PlantVillage color leaf dataset from its official/verified source (for example Kaggle `abdallahalidev/plantvillage-dataset` or `emmarex/plantdisease`, verifying exact class folders before training).

Expected folder layout:
```
plantvillage_color/
  Apple___Apple_scab/
  Apple___Black_rot/
  Apple___Cedar_apple_rust/
  Apple___healthy/
  Potato___Early_blight/
  Potato___Late_blight/
  Potato___healthy/
  Tomato___Bacterial_spot/
  Tomato___Early_blight/
  Tomato___Late_blight/
  Tomato___Leaf_Mold/
  Tomato___Septoria_leaf_spot/
  Tomato___Spider_mites Two-spotted_spider_mite/
  Tomato___Target_Spot/
  Tomato___Tomato_Yellow_Leaf_Curl_Virus/
  Tomato___Tomato_mosaic_virus/
  Tomato___healthy/
```

## 3. Run Training & Held-Out Evaluation
```bash
!python train_mobilenetv2.py \
  --dataset_dir /content/plantvillage_color \
  --output_dir /content/khetrakshak_artifacts \
  --model_version mobilenetv2-pv-v1.0.0 \
  --epochs_head 8 \
  --epochs_finetune 12
```

To evaluate generalization on **independent real-field photographs** (recommended before setting production thresholds):
```bash
!python train_mobilenetv2.py \
  --dataset_dir /content/plantvillage_color \
  --external_val_dir /content/independent_field_val \
  --output_dir /content/khetrakshak_artifacts
```

## 4. What Gets Exported
- `khetrakshak_mobilenetv2.keras` — trained model weights
- `class_labels.json` — exact verified class list & order used during training
- `training_history.json` — loss/accuracy curves across Stage 1 and Stage 2
- `evaluation_report.json` — per-class precision/recall/F1, Macro F1, confusion matrix, and confidence threshold sweep
- `confusion_matrix.png` — visual confusion matrix

## 5. Choosing `CONFIDENCE_THRESHOLD`
Review `test_evaluation.confidence_threshold_sweep` (and `external_field_validation` if supplied) inside `evaluation_report.json` to select a threshold that balances coverage against selective accuracy. Set `CONFIDENCE_THRESHOLD` on both the FastAPI service and the Express backend (`ML_CONFIDENCE_THRESHOLD`).

## 6. Real-World Limitations
- PlantVillage photographs use controlled laboratory backgrounds and single detached leaves.
- Real Indian farm images contain bright glare, dust, overlapping canopies, and multiple co-occurring stresses.
- Never claim field diagnostic accuracy based solely on PlantVillage test splits. Collect region-specific field validation images (with KVK/agronomist labels) and treat every prediction as **decision support**, not a guaranteed diagnosis.

## 7. Deploy Artifacts to FastAPI Service
Copy these two files into `ml-service/models/`:
- `khetrakshak_mobilenetv2.keras`
- `class_labels.json`
