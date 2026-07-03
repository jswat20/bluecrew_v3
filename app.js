// app.js

let currentPage = "dashboard";

const pages = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Assignments, Schedules, and Activity."
  },
  schedule: {
    title: "Schedule",
    subtitle: "View and Manage Game Schedules."
  },
  crew: {
    title: "Crew",
    subtitle: "Manage Crew Records, Eligibility, and Assignments."
  },
  reports: {
    title: "Reports",
    subtitle: "Track Coverage, Assignments, and Season Activity."
  },
  settings: {
    title: "Settings",
    subtitle: "Manage Fields, Levels, Teams, and Time Slots."
  },
  admin: {
    title: "Admin",
    subtitle: "Administrative Tools and Controls."
  }
};

function initializeApp() {
  games = loadGames();
  crew = loadCrew();

  ensureDataIds();
  migrateCrewIds();
  
  migrationService.migrateGames();

  setupNavigation();
  setupRoleSwitcher();

  renderPage("dashboard");
}

function setupNavigation() {
  document.querySelectorAll(".nav-link").forEach(button => {
    button.addEventListener("click", () => {
      renderPage(button.dataset.page);
    });
  });
}

function setupRoleSwitcher() {
  const adminButton = document.getElementById("admin-role-btn");
  const umpireButton = document.getElementById("umpire-role-btn");

  if (!adminButton || !umpireButton) return;

  adminButton.addEventListener("click", () => {
    authService.loginAsAdmin();

    adminButton.classList.add("active");
    umpireButton.classList.remove("active");

    renderPage(currentPage);
  });

  umpireButton.addEventListener("click", () => {
    authService.loginAsUmpire();

    umpireButton.classList.add("active");
    adminButton.classList.remove("active");

    renderPage(currentPage);
  });
}

function renderPage(page) {
  currentPage = page;

  if (typeof closeAssignDrawer === "function") {
    closeAssignDrawer();
  }

  updateActiveNav(page);
  updateHeader(page);

  const content = document.getElementById("app-content");
  if (!content) return;

  if (authService.isUmpire()) {
    content.innerHTML = renderUmpireView(page);
  } else {
    content.innerHTML = renderAdminView(page);
  }

  runPageSetup(page);
}

function runPageSetup(page) {
  if (page !== "schedule") return;

  if (authService.isAdmin()) {
    currentScheduleDate =
      currentScheduleDate || gameService.getFirstDateOrToday();

    renderScheduleContent();
  }
}

function renderAdminView(page) {
  const renderers = {
    dashboard: typeof renderDashboard === "function" ? renderDashboard : null,
    schedule: typeof renderSchedule === "function" ? renderSchedule : null,
    crew: typeof renderCrew === "function" ? renderCrew : null,
    reports: typeof renderReports === "function" ? renderReports : null,
    settings: typeof renderSettings === "function" ? renderSettings : null,
    admin: typeof renderAdmin === "function" ? renderAdmin : null
  };

  const renderer = renderers[page];

  return renderer
    ? renderer()
    : placeholderPage("Page Not Found", "This page does not exist yet.");
}

function renderUmpireView(page) {

  switch (page) {

    case "dashboard":
      return typeof renderCrewDashboard === "function"
        ? renderCrewDashboard()
        : placeholderPage(
            "Crew Dashboard",
            "Crew dashboard is unavailable."
          );

    case "schedule":
      return typeof renderCrewDashboard === "function"
        ? renderCrewDashboard()
        : placeholderPage(
            "Crew Dashboard",
            "Crew dashboard is unavailable."
          );

    default:
      return placeholderPage(
        "Coming Soon",
        "This page is not yet available for crew members."
      );
  }

}

function updateActiveNav(page) {
  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });
}

function updateHeader(page) {
  const pageConfig = pages[page] || {
    title: "BlueCrew",
    subtitle: ""
  };

  const title = document.getElementById("page-title");
  const subtitle = document.getElementById("page-subtitle");

  if (title) title.textContent = pageConfig.title;
  if (subtitle) subtitle.textContent = pageConfig.subtitle;
}

function renderGameRow(game) {
  const assigned = assignmentService.isAssigned(game);

  const statusClass = assigned
    ? "status-assigned"
    : "status-unassigned";

  const statusText = assigned
    ? "Assigned"
    : "Unassigned";

  const crewText = assigned
    ? crewService.getDisplayName(game.crewId)
    : "Needs umpire";

  return `
    <div class="game-row">
      <div>
        <strong>${game.awayTeam} @ ${game.homeTeam}</strong>
        <p>${formatDate(game.date)} • ${game.time} • ${game.field} • ${game.level}</p>
      </div>

      <div class="game-row-right">
        <span class="status-pill ${statusClass}">${statusText}</span>
        <span class="umpire-name">${crewText}</span>
      </div>
    </div>
  `;
}

function formatDate(dateString) {
  if (!dateString) return "";

  const date = new Date(`${dateString}T00:00:00`);

  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
}

function placeholderPage(title, message) {
  return `
    <div class="card">
      <h3>${title}</h3>
      <p class="placeholder">${message}</p>
    </div>
  `;
}

initializeApp();