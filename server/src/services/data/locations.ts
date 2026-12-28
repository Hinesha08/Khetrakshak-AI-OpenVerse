export interface DistrictOption {
  district: string;
  latitude: number;
  longitude: number;
}

export interface StateOption {
  state: string;
  districts: DistrictOption[];
}

export const INDIA_LOCATIONS: StateOption[] = [
  {
    state: 'Maharashtra',
    districts: [
      { district: 'Nashik', latitude: 19.9975, longitude: 73.7898 },
      { district: 'Pune', latitude: 18.5204, longitude: 73.8567 },
      { district: 'Nagpur', latitude: 21.1458, longitude: 79.0882 },
      { district: 'Ahmednagar', latitude: 19.0948, longitude: 74.748 },
      { district: 'Satara', latitude: 17.6805, longitude: 74.0183 },
      { district: 'Kolhapur', latitude: 16.705, longitude: 74.2433 },
      { district: 'Jalgaon', latitude: 21.0077, longitude: 75.5626 },
      { district: 'Amravati', latitude: 20.9374, longitude: 77.7796 },
    ],
  },
  {
    state: 'Punjab',
    districts: [
      { district: 'Ludhiana', latitude: 30.901, longitude: 75.8573 },
      { district: 'Amritsar', latitude: 31.634, longitude: 74.8723 },
      { district: 'Bathinda', latitude: 30.211, longitude: 74.9455 },
      { district: 'Patiala', latitude: 30.3398, longitude: 76.3869 },
      { district: 'Jalandhar', latitude: 31.326, longitude: 75.5762 },
    ],
  },
  {
    state: 'Haryana',
    districts: [
      { district: 'Hisar', latitude: 29.1492, longitude: 75.7217 },
      { district: 'Karnal', latitude: 29.6857, longitude: 76.9905 },
      { district: 'Rohtak', latitude: 28.8955, longitude: 76.6066 },
      { district: 'Sirsa', latitude: 29.5349, longitude: 75.028 },
    ],
  },
  {
    state: 'Uttar Pradesh',
    districts: [
      { district: 'Agra', latitude: 27.1767, longitude: 78.0081 },
      { district: 'Meerut', latitude: 28.9845, longitude: 77.7064 },
      { district: 'Lucknow', latitude: 26.8467, longitude: 80.9462 },
      { district: 'Varanasi', latitude: 25.3176, longitude: 82.9739 },
      { district: 'Kanpur', latitude: 26.4499, longitude: 80.3319 },
    ],
  },
  {
    state: 'Madhya Pradesh',
    districts: [
      { district: 'Indore', latitude: 22.7196, longitude: 75.8577 },
      { district: 'Bhopal', latitude: 23.2599, longitude: 77.4126 },
      { district: 'Ujjain', latitude: 23.1765, longitude: 75.7885 },
      { district: 'Jabalpur', latitude: 23.1815, longitude: 79.9864 },
    ],
  },
  {
    state: 'Rajasthan',
    districts: [
      { district: 'Jaipur', latitude: 26.9124, longitude: 75.7873 },
      { district: 'Sikar', latitude: 27.6094, longitude: 75.1399 },
      { district: 'Sri Ganganagar', latitude: 29.9038, longitude: 73.8772 },
      { district: 'Churu', latitude: 28.292, longitude: 74.9672 },
      { district: 'Kota', latitude: 25.2138, longitude: 75.8648 },
    ],
  },
  {
    state: 'Gujarat',
    districts: [
      { district: 'Anand', latitude: 22.5645, longitude: 72.9289 },
      { district: 'Rajkot', latitude: 22.3039, longitude: 70.8022 },
      { district: 'Junagadh', latitude: 21.5222, longitude: 70.4579 },
      { district: 'Banaskantha (Palanpur)', latitude: 24.1724, longitude: 72.4346 },
    ],
  },
  {
    state: 'Karnataka',
    districts: [
      { district: 'Bengaluru Rural', latitude: 13.2846, longitude: 77.6078 },
      { district: 'Mysuru', latitude: 12.2958, longitude: 76.6394 },
      { district: 'Belagavi', latitude: 15.8497, longitude: 74.4977 },
      { district: 'Dharwad', latitude: 15.4589, longitude: 75.0078 },
    ],
  },
  {
    state: 'Himachal Pradesh',
    districts: [
      { district: 'Shimla', latitude: 31.1048, longitude: 77.1734 },
      { district: 'Kullu', latitude: 31.9579, longitude: 77.1095 },
      { district: 'Solan', latitude: 30.9045, longitude: 77.0967 },
    ],
  },
];

export const COMMON_CROPS = [
  'Tomato',
  'Potato',
  'Wheat',
  'Mustard',
  'Onion',
  'Grape',
  'Chickpea',
  'Sugarcane',
  'Cotton',
  'Pea',
  'Chilli',
  'Rice',
  'Soybean',
  'Maize',
];
