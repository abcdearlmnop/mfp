# MacroTrack

A free, private calorie and macro tracker. Type a food, enter the grams, and it shows calories,
protein, carbs and fat instantly. Logging it deducts from your daily calorie goal.

## Features
- Food search: built-in list, your custom foods, and the USDA FoodData Central database
- Live calorie/macro preview before logging
- Calories left = goal − food + exercise, with macro progress bars
- Goal calculator (Mifflin-St Jeor + activity + chosen deficit)
- 7-day history, weight log, JSON backup/restore

## Setup
1. Get a free USDA API key: https://fdc.nal.usda.gov/api-key-signup
   (the app works with `DEMO_KEY`, but that key has very low limits).
2. Open the app → Settings → paste your key → Save.

## Deploy on GitHub Pages
Repo → Settings → Pages → Source: "Deploy from a branch" → `main` / root → Save.
Your app will be at `https://<username>.github.io/<repo-name>/`.

## Data
Entries are saved in your browser (localStorage) on each device. Use Export regularly as a backup.
Nutrition values are estimates.