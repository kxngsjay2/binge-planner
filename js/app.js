const API = "https://api.tvmaze.com";

const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const statusBox = document.getElementById("status");
const resultsSection = document.getElementById("resultsSection");
const resultsList = document.getElementById("resultsList");
const showSection = document.getElementById("showSection");
const plannerArea = document.getElementById("plannerArea");
const seasonSelect = document.getElementById("seasonSelect");
const chart = document.getElementById("seasonChart");

let currentShowId = null;
let episodes = [];
let lastAction = null;

async function getJSON(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error("Request failed: " + response.status);
    }
    return response.json();
}

function showStatus(type, message, canRetry) {
    statusBox.innerHTML = "";

    const box = document.createElement("div");
    box.className = "alert mb-0";
    if (type === "loading") box.classList.add("alert-info");
    if (type === "empty") box.classList.add("alert-warning");
    if (type === "error") box.classList.add("alert-danger");

    if (type === "loading") {
        const spinner = document.createElement("span");
        spinner.className = "spinner-border spinner-border-sm me-2";
        spinner.setAttribute("aria-hidden", "true");
        box.appendChild(spinner);
    }

    box.appendChild(document.createTextNode(message));

    if (canRetry) {
        const retryBtn = document.createElement("button");
        retryBtn.type = "button";
        retryBtn.className = "btn btn-sm btn-outline-danger ms-3";
        retryBtn.textContent = "Retry";
        retryBtn.addEventListener("click", function () {
            lastAction();
        });
        box.appendChild(retryBtn);
    }

    statusBox.appendChild(box);
}

function clearStatus() {
    statusBox.innerHTML = "";
}

// summary comes with HTML tags, so keep only the text
function toPlainText(html) {
    if (!html) return "No summary available.";
    const doc = new DOMParser().parseFromString(html, "text/html");
    return doc.body.textContent;
}

function getYear(show) {
    if (show.premiered) return show.premiered.slice(0, 4);
    return "Year unknown";
}

function getImage(show) {
    if (show.image && show.image.medium) return show.image.medium;
    return "images/no-image.svg";
}

function getMeta(show) {
    const language = show.language || "Language unknown";
    const genres = show.genres && show.genres.length > 0 ? show.genres.join(", ") : "No genre listed";
    return getYear(show) + " · " + language + " · " + genres;
}

// 1 -> "1 episode", 5 -> "5 episodes"
function episodeText(count) {
    if (count === 1) return "1 episode";
    return count + " episodes";
}

function formatRuntime(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours + " h " + mins + " min";
}

/* ---------- Search ---------- */

async function searchShows(query) {
    lastAction = function () { searchShows(query); };
    resultsSection.hidden = true;
    showStatus("loading", 'Searching for "' + query + '"...');

    try {
        const data = await getJSON(API + "/search/shows?q=" + encodeURIComponent(query));
        if (data.length === 0) {
            showStatus("empty", 'No shows found for "' + query + '". Try another title.');
            return;
        }
        clearStatus();
        showResults(data);
    } catch (error) {
        showStatus("error", "Could not load search results. Check your connection.", true);
    }
}

function showResults(results) {
    resultsList.innerHTML = "";

    for (const result of results) {
        const show = result.show;

        const item = document.createElement("li");
        item.className = "col-12 col-md-6 col-lg-4";

        const button = document.createElement("button");
        button.type = "button";
        button.className = "result-btn";

        const img = document.createElement("img");
        img.src = getImage(show);
        img.alt = "";

        const text = document.createElement("span");
        const title = document.createElement("span");
        title.className = "result-title";
        title.textContent = show.name;
        const meta = document.createElement("span");
        meta.className = "result-meta";
        meta.textContent = getMeta(show);
        text.appendChild(title);
        text.appendChild(meta);

        button.appendChild(img);
        button.appendChild(text);
        button.addEventListener("click", function () {
            selectShow(show);
        });

        item.appendChild(button);
        resultsList.appendChild(item);
    }

    resultsSection.hidden = false;
}

/* ---------- Selected show + episodes ---------- */

async function selectShow(show) {
    currentShowId = show.id;
    lastAction = function () { selectShow(show); };

    const image = document.getElementById("showImage");
    image.src = getImage(show);
    image.alt = show.name + " poster";
    document.getElementById("showTitle").textContent = show.name;
    document.getElementById("showMeta").textContent = getMeta(show) + " · " + (show.status || "Status unknown");
    document.getElementById("showSummary").textContent = toPlainText(show.summary);

    plannerArea.hidden = true;
    showSection.hidden = false;
    document.getElementById("showTitle").focus();
    showStatus("loading", "Loading episodes for " + show.name + "...");

    try {
        const data = await getJSON(API + "/shows/" + show.id + "/episodes");

        // stop old responses if the user picked another show
        if (show.id !== currentShowId) return;

        if (data.length === 0) {
            showStatus("empty", "No episode list is available for this show.");
            return;
        }

        episodes = data;
        clearStatus();
        fillSeasonSelect();
        updateSeason();
        plannerArea.hidden = false;
    } catch (error) {
        if (show.id !== currentShowId) return;
        showStatus("error", "Could not load episodes for " + show.name + ".", true);
    }
}

function countBySeason() {
    const counts = {};
    for (const episode of episodes) {
        if (counts[episode.season]) {
            counts[episode.season]++;
        } else {
            counts[episode.season] = 1;
        }
    }
    return counts;
}

function fillSeasonSelect() {
    const counts = countBySeason();
    seasonSelect.innerHTML = "";
    for (const season in counts) {
        const option = document.createElement("option");
        option.value = season;
        option.textContent = "Season " + season + " (" + episodeText(counts[season]) + ")";
        seasonSelect.appendChild(option);
    }
}

/* ---------- Season feature ---------- */

function updateSeason() {
    const season = Number(seasonSelect.value);
    const seasonEpisodes = episodes.filter(function (episode) {
        return episode.season === season;
    });

    let totalMinutes = 0;
    let missingRuntime = 0;
    for (const episode of seasonEpisodes) {
        if (episode.runtime) {
            totalMinutes += episode.runtime;
        } else {
            missingRuntime++;
        }
    }

    let summary = "Season " + season + " has " + episodeText(seasonEpisodes.length) + ". Total runtime: " + formatRuntime(totalMinutes) + ".";
    if (missingRuntime > 0) {
        summary += " (" + episodeText(missingRuntime) + " with no runtime listed.)";
    }
    document.getElementById("seasonSummary").textContent = summary;

    fillEpisodeTable(seasonEpisodes);

    const counts = countBySeason();
    drawChart(counts, season);
    fillChartText(counts, season);
}

function fillEpisodeTable(list) {
    const table = document.getElementById("episodeTable");
    table.innerHTML = "";

    for (const episode of list) {
        const row = document.createElement("tr");
        const values = [
            episode.number || "Special",
            episode.name || "Untitled",
            episode.airdate || "TBA",
            episode.runtime ? episode.runtime + " min" : "Unknown"
        ];
        for (const value of values) {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        }
        table.appendChild(row);
    }
}

/* ---------- Canvas chart ---------- */

function drawChart(counts, selectedSeason) {
    const ctx = chart.getContext("2d");
    const seasons = Object.keys(counts);
    const max = Math.max(...Object.values(counts));
    const left = 30;
    const bottom = chart.height - 30;
    const chartHeight = bottom - 30;
    const slot = (chart.width - left * 2) / seasons.length;
    const barWidth = Math.min(slot * 0.7, 60);

    ctx.clearRect(0, 0, chart.width, chart.height);
    ctx.font = "14px Arial";
    ctx.textAlign = "center";

    seasons.forEach(function (season, i) {
        const count = counts[season];
        const barHeight = (count / max) * chartHeight;
        const x = left + i * slot + (slot - barWidth) / 2;
        const y = bottom - barHeight;

        ctx.fillStyle = Number(season) === selectedSeason ? "#5b3cc4" : "#c5c9d3";
        ctx.fillRect(x, y, barWidth, barHeight);

        ctx.fillStyle = "#222";
        ctx.fillText(count, x + barWidth / 2, y - 6);
        ctx.fillText("S" + season, x + barWidth / 2, bottom + 20);
    });

    chart.setAttribute("aria-label", "Bar chart of episodes per season. Season " + selectedSeason + " is selected with " + episodeText(counts[selectedSeason]) + ".");
}

// text version of the chart
function fillChartText(counts, selectedSeason) {
    const list = document.getElementById("chartText");
    list.innerHTML = "";
    for (const season in counts) {
        const item = document.createElement("li");
        item.textContent = "Season " + season + ": " + episodeText(counts[season]);
        if (Number(season) === selectedSeason) {
            item.textContent += " (selected)";
            item.className = "fw-semibold";
        }
        list.appendChild(item);
    }
}

/* ---------- Events ---------- */

searchForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const query = searchInput.value.trim();
    if (query === "") return;
    searchShows(query);
});

seasonSelect.addEventListener("change", updateSeason);
