# Little Forest 🌱

A mobile wellness app that turns small daily activities into a growing tree.
It is designed for young people who find it hard to get going or get outside.

**Live demo:** https://seeun59.github.io/little-forest/ (best on a phone)

![Little Forest screens](docs/screens.png)

## What you can do

- **Log your day with a photo.** Take a picture or choose one from your album, and the time is added.
- **Get your activity recognized.** An image model runs in the browser and suggests an activity. You confirm or correct it, then earn 50 points.
- **Grow a tree.** Points take it from sprout to full tree. Cheers from friends appear as apples.
- **Track a walk.** GPS distance earns 10 points per 100 m. An indoor demo mode is included.
- **Ask for a suggestion.** The companion uses your logs, the time of day, and live weather.
- **Switch between Korean and English** in Profile.

## Design decisions

| Problem | Decision |
|---|---|
| Showing exact locations can feel unsafe | Other users appear only as totals for each district |
| Free-text messages can hurt someone | Cheers use ready-made messages |
| Image recognition makes mistakes | The app asks when unsure, and the user always has the final say |
| Daily photos are private | Photos stay in the browser and are never uploaded |
| Rewards could be claimed twice | Each photo can earn points only once |

## How it works

HTML, CSS and JavaScript, with no build step.

| Part | Technology |
|---|---|
| Photo recognition | MobileNetV2 (ImageNet) with ONNX Runtime Web |
| Walk tracking | Geolocation API, with filters for weak signals and sudden jumps |
| Camera and storage | MediaDevices API, localStorage |
| Weather | Open-Meteo API |

## What is real and what is a demo

- Friends, district totals and incoming cheers are **sample data**. There is no server.
- The companion is **rule-based**, not a large language model.
- The model knows general objects, not activities, so gym photos are often unclear.
- Little Forest supports daily habits. It does not diagnose or treat any condition.

## Project background

Little Forest began as a team project at Chungnam National University in 2026.
The team designed it in Figma and developed it with Flutter.
This repository is a web version built from the final Figma prototype, with AI-assisted coding.

- **Team:** (add names, with permission)
- **My role:** (add what you did)

## Run it locally

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. Opening `index.html` directly will not load the image model.

## Credits

- [MobileNetV2](https://github.com/onnx/models) from the ONNX Model Zoo (Apache-2.0)
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT)
- Weather data by [Open-Meteo](https://open-meteo.com/) (CC BY 4.0)
