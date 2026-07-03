// js/schedule/assignmentDrawer.js

let activeAssignmentGameId = null;

function getCrewDisplayName(member) {
  if (!member) return "Unnamed Crew Member";

  return (
    member.name ||
    member.fullName ||
    `${member.firstName || ""} ${member.lastName || ""}`.trim() ||
    member.email ||
    "Unnamed Crew Member"
  );
}

function openAssignmentDrawer(gameId) {
  const game = gameService.getById(gameId);

  if (!game) {
    toastService.show("Game not found.");
    return;
  }

  activeAssignmentGameId = gameId;

  const result = crewBuilderService.createDraft(game);

  if (!result.success) {
    toastService.show(result.message);
    return;
  }

  renderAssignmentDrawer();
}

// Backward compatibility for older buttons
function openAssignDrawer(gameId) {
  openAssignmentDrawer(gameId);
}

function closeAssignmentDrawer() {
  crewBuilderService.discard();
  activeAssignmentGameId = null;

  const existing = document.querySelector(".assignment-drawer-overlay");
  if (existing) existing.remove();
}

function cancelCrewBuilder() {
  closeAssignmentDrawer();
}

function renderAssignmentDrawer() {
  const existing = document.querySelector(".assignment-drawer-overlay");
  if (existing) existing.remove();

  const draft = crewBuilderService.getDraft();
  if (!draft) return;

  const game = draft.game;
  const assignments = draft.assignments || [];

  const validation = crewBuilderService.validate();
  const issues = validation.data?.issues || [];

  const overlay = document.createElement("div");
  overlay.className = "assignment-drawer-overlay";

  overlay.innerHTML = `
    <div class="assignment-drawer">
      <div class="assignment-drawer-header">
        <div>
          <h2>Build Crew</h2>
          <p>
            ${formatDate(game.date)} · ${game.time}<br>
            ${game.awayTeam} @ ${game.homeTeam}
          </p>
        </div>

        <button class="drawer-close-btn" onclick="cancelCrewBuilder()">×</button>
      </div>

      ${renderCrewBuilderValidation(issues)}

      <div class="assignment-drawer-body">
        ${assignments.map(renderCrewBuilderSlot).join("")}
      </div>

      <div class="assignment-drawer-footer">
        <button class="secondary-btn" onclick="autoFillCrewDraft()">
          Auto Fill Crew
        </button>

        <button class="secondary-btn" onclick="cancelCrewBuilder()">
          Cancel
        </button>

        <button class="primary-btn" onclick="saveCrewDraft()">
          Save Crew
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
}

function renderCrewBuilderSlot(assignment) {
  const crewMembers = crewService
    .getAll()
    .filter(member => member.active !== false);

  const crewOptions = crewMembers
    .map(member => {
      const displayName = getCrewDisplayName(member);

      return `
        <option
          value="${member.id}"
          ${String(member.id) === String(assignment.crewId) ? "selected" : ""}
        >
          ${displayName}
        </option>
      `;
    })
    .join("");

  const lockedLabel = assignment.locked
    ? `<span class="slot-lock-label">Locked</span>`
    : "";

  return `
    <div class="crew-builder-slot ${assignment.locked ? "locked" : ""}">
      <div class="crew-builder-slot-info">
        <strong>${assignment.position}</strong>
        ${lockedLabel}
      </div>

      <div class="crew-builder-slot-controls">
        <select
          ${assignment.locked ? "disabled" : ""}
          onchange="updateDraftAssignment('${assignment.id}', this.value)"
        >
          <option value="">Needs crew member</option>
          ${crewOptions}
        </select>

        <button
          class="secondary-btn small-btn"
          onclick="toggleAssignmentLock('${assignment.id}')"
        >
          ${assignment.locked ? "Unlock" : "Lock"}
        </button>
      </div>
    </div>
  `;
}

function renderCrewBuilderValidation(issues) {

  if (!issues.length) {
    return `
      <div class="drawer-validation success">
        ✅ Crew is ready to save.
      </div>
    `;
  }

  return `
    <div class="drawer-validation">
      ${issues.map(issue => `
        <div class="validation-${issue.severity}">
          ${issue.severity === "error" ? "⛔" : "⚠️"}
          ${issue.message}
        </div>
      `).join("")}
    </div>
  `;
}

function updateDraftAssignment(assignmentId, crewId) {
  const result = crewBuilderService.updateAssignment(assignmentId, crewId);

  if (!result.success) {
    toastService.show(result.message);
    return;
  }

  renderAssignmentDrawer();
}

function toggleAssignmentLock(assignmentId) {
  const draft = crewBuilderService.getDraft();

  if (!draft) {
    toastService.show("No active crew draft.");
    return;
  }

  const assignment = draft.assignments.find(item => item.id === assignmentId);

  if (!assignment) {
    toastService.show("Assignment slot not found.");
    return;
  }

  assignment.locked = !assignment.locked;

  renderAssignmentDrawer();
}

function autoFillCrewDraft() {
  const result = crewBuilderService.autoFill();

  toastService.show(result.message);

  renderAssignmentDrawer();
}

function saveCrewDraft() {
  const result = crewBuilderService.commit();

  toastService.show(result.message);

  if (!result.success) {
    renderAssignmentDrawer();
    return;
  }

  const existing = document.querySelector(".assignment-drawer-overlay");
  if (existing) existing.remove();

  activeAssignmentGameId = null;

  if (typeof renderScheduleContent === "function") {
    renderScheduleContent();
  } else if (typeof renderPage === "function") {
    renderPage("schedule");
  }
}