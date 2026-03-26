# Eco Environmental Dashboard

React + Vite приложение за визуализация на екологични индикатори с интерактивна карта, филтри, търсене и сравнение между държави.

## Какво включва

- Данни от 2 външни източника:
  - Open-Meteo API: текуща температура и качество на въздуха (AQI, PM2.5, PM10)
  - Our World in Data CO2 dataset: исторически CO2 емисии по държави
- Интерактивна карта (Leaflet) с цветни маркери според AQI
- Линейна графика за CO2 тренд във времето
- Bar графика за сравнение на държави по последни CO2 стойности
- Сравнение на 2 държави в обща графика
- Филтриране по континент, период и търсене по държава
- Локално кеширане в `localStorage`
- Responsive дизайн за desktop и mobile

## Стартиране

```bash
npm install
npm run dev
```

## Build и lint

```bash
npm run lint
npm run build
```

## Структура

- `src/services/api.js` - заявки към Open-Meteo и OWID
- `src/services/cache.js` - TTL cache слой
- `src/components/MapView.jsx` - карта и маркери
- `src/components/Charts.jsx` - графики (Recharts)
- `src/utils/helpers.js` - трансформации и форматиране
- `src/data/countries.js` - държави, континенти и периоди

