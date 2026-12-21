# Binge Planner

A simple web app for viewers who want to plan a binge-watch. Search for a TV show, pick it, choose a season and see how many episodes it has and how long it takes to watch.

**Author:** Jabulani Jackson (2401010288)
**Course:** CS318 Dynamic Websites & Applications – Assignment 3 (VTDI)

- **Live site:** https://binge-planner-jabulani.netlify.app
- **Repository:** https://github.com/kxngsjay2/binge-planner

## Features

- Search shows by title (TVmaze search endpoint) and pick a result.
- Results show the title, premiere year, language and genres.
- Selecting a show loads its episodes with a second request using the show's ID.
- Season picker: shows the season's episodes and total runtime.
- Canvas bar chart of episodes per season, redrawn when the season changes, with a label and a text version.
- Loading, no results and error messages, with a Retry button.
- Fallbacks for missing images, years, languages, genres, summaries, air dates and runtimes.
- Works at phone and desktop widths and with the keyboard only.

## How to run

1. Download or clone this repository.
2. Open `index.html` in a browser (or use VS Code Live Server).
3. An internet connection is needed for the TVmaze API and Bootstrap.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page structure |
| `css/style.css` | My styles |
| `js/app.js` | API requests, season feature, canvas chart, error handling |
| `images/no-image.svg` | Placeholder when a show has no image |

## API requests

| User action | Request |
|---|---|
| Search | `GET https://api.tvmaze.com/search/shows?q={title}` |
| Select a show | `GET https://api.tvmaze.com/shows/{id}/episodes` |

## Credits

- Show data: [TVmaze](https://www.tvmaze.com/) – [TVmaze API](https://www.tvmaze.com/api), licensed CC BY-SA.
- [Bootstrap 5](https://getbootstrap.com/) for layout.

## AI use

Claude (an AI assistant) was used to help write, test and explain the code. I reviewed and tested the app and can explain how every part works.
