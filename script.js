
const form = document.querySelector("#searchForm");
const input = document.querySelector("#usernameInput");
const button = document.querySelector("#searchButton");
const result = document.querySelector("#result");

let currentRequest = 0;

// Icons
function refreshIcons() {
  lucide.createIcons();
}

// Skeleton loader
function showSkeleton() {
  result.innerHTML = `
    <div class="skeleton-card">
      <div class="skeleton-top">
        <div class="skeleton skeleton-avatar"></div>
        <div class="skeleton-lines">
          <div class="skeleton skeleton-line medium"></div>
          <div class="skeleton skeleton-line short"></div>
          <div class="skeleton skeleton-line long"></div>
        </div>
      </div>

      <div class="skeleton-stats">
        ${Array(4).fill('<div class="skeleton skeleton-stat"></div>').join("")}
      </div>

      <div class="skeleton skeleton-line medium"></div>
      ${Array(3).fill('<div class="skeleton skeleton-repo"></div>').join("")}
    </div>
  `;
}

// Error message
function showError(message) {
  result.innerHTML = `
    <div class="error-message">
      <i data-lucide="alert-circle"></i>
      <span>${message}</span>
    </div>
  `;
  refreshIcons();
}

// Safe text helper
function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// Search user
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = input.value.trim();

  if (!username) {
    input.focus();
    return;
  }

  const requestId = ++currentRequest;

  button.disabled = true;
  button.innerHTML = "Searching...";
  showSkeleton();

  try {
    const [profileResponse, repoResponse] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`),
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=100`)
    ]);

    if (requestId !== currentRequest) return;

    if (profileResponse.status === 404) {
      throw new Error("No user found. Please check the username.");
    }

    if (profileResponse.status === 403 || profileResponse.status === 429) {
      throw new Error("GitHub API rate limit reached. Try again later.");
    }

    if (!profileResponse.ok) {
      throw new Error("Unable to fetch GitHub profile.");
    }

    if (!repoResponse.ok) {
      throw new Error("Unable to fetch repositories.");
    }

    const user = await profileResponse.json();
    const repositories = await repoResponse.json();

    if (requestId !== currentRequest) return;

    renderProfile(user, repositories);

  } catch (error) {
    if (requestId === currentRequest) {
      showError(error.message || "Something went wrong.");
    }
  } finally {
    if (requestId === currentRequest) {
      button.disabled = false;
      button.innerHTML = 'Search <i data-lucide="arrow-up-right"></i>';
      refreshIcons();
    }
  }
});

// Render profile card
function renderProfile(user, repositories) {
  const topRepos = [...repositories]
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 3);

  const website = user.blog
    ? (/^https?:\/\//i.test(user.blog)
        ? user.blog
        : `https://${user.blog}`)
    : null;

  const details = [
    user.location
      ? `<span class="detail"><i data-lucide="map-pin"></i>${escapeHTML(user.location)}</span>`
      : "",
    website
      ? `<span class="detail"><i data-lucide="link"></i><a href="${escapeHTML(website)}" target="_blank" rel="noopener noreferrer">Website</a></span>`
      : "",
    `<span class="detail"><i data-lucide="calendar-days"></i>Joined ${new Date(user.created_at).toLocaleDateString("en-US", { month: "short", year: "numeric" })}</span>`,
    user.company
      ? `<span class="detail"><i data-lucide="building-2"></i>${escapeHTML(user.company)}</span>`
      : ""
  ].filter(Boolean).join("");

  const repoHTML = topRepos.length
    ? topRepos.map(repo => `
      <article class="repo">
        <div class="repo-info">
          <a class="repo-name" href="${repo.html_url}" target="_blank" rel="noopener noreferrer">
            ${escapeHTML(repo.name)}
          </a>
          <p class="repo-description">
            ${escapeHTML(repo.description || "No description available.")}
          </p>
        </div>

        <div class="repo-meta">
          <span><i data-lucide="star"></i>${repo.stargazers_count}</span>
          <span>${escapeHTML(repo.language || "Other")}</span>
        </div>
      </article>
    `).join("")
    : `<p class="repo-description">No public repositories found.</p>`;

  result.innerHTML = `
    <article class="profile-card">

      <div class="profile-top">
        <img
          class="avatar"
          src="${escapeHTML(user.avatar_url)}"
          alt="${escapeHTML(user.login)}"
        >

        <div class="profile-info">
          <h2>${escapeHTML(user.name || user.login)}</h2>

          <a class="username"
             href="${user.html_url}"
             target="_blank"
             rel="noopener noreferrer">
            @${escapeHTML(user.login)}
          </a>

          <p class="bio">
            ${escapeHTML(user.bio || "No bio available.")}
          </p>
        </div>

        <a class="view-profile"
           href="${user.html_url}"
           target="_blank"
           rel="noopener noreferrer">
          View Profile
          <i data-lucide="external-link"></i>
        </a>
      </div>

      <div class="stats">
        <div class="stat">
          <h3>${user.public_repos}</h3>
          <p>Repositories</p>
        </div>

        <div class="stat">
          <h3>${user.followers}</h3>
          <p>Followers</p>
        </div>

        <div class="stat">
          <h3>${user.following}</h3>
          <p>Following</p>
        </div>

        <div class="stat">
          <h3>${user.public_gists}</h3>
          <p>Gists</p>
        </div>
      </div>

      <div class="details">
        ${details || '<span class="detail">No additional details available.</span>'}
      </div>

      <div class="repo-heading">
        <h3>Popular Repositories</h3>
        <a href="${user.html_url}?tab=repositories"
           target="_blank"
           rel="noopener noreferrer">
          View all →
        </a>
      </div>

      <div class="repo-list">
        ${repoHTML}
      </div>

    </article>
  `;

  refreshIcons();
}

// Initial icons
refreshIcons();