
const API = "/api";

let token = localStorage.getItem("token");
let currentUser = JSON.parse(localStorage.getItem("user") || "null");
let currentClaimItemId = null;
let currentDeleteItemId = null;

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

async function request(url, method = "GET", data = null) {
    const options = {
        method,
        headers: {}
    };

    if (token) {
        options.headers.Authorization = `Bearer ${token}`;
    }

    if (data) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(data);
    }

    const response = await fetch(API + url, options);
    const text = await response.text();
    let result = {};

    if (text) {
        try {
            result = JSON.parse(text);
        } catch (error) {
            throw new Error("Server returned an invalid response");
        }
    }

    if (!response.ok) {
        throw new Error(result.message || "Something went wrong");
    }

    return result;
}

function showPage(page) {
    if (["dashboard", "report"].includes(page) && !currentUser) {
        showToast("Please login first.", "warning");
        page = "login";
    }

    if (page === "admin" && currentUser?.role !== "admin") {
        showToast("Admin access required.", "warning");
        page = "home";
    }

    document.querySelectorAll(".page").forEach(section => {
        section.classList.remove("active");
    });

    document.getElementById(page).classList.add("active");

    if (page === "home") loadItems();
    if (page === "dashboard") loadDashboard();
    if (page === "admin") loadAdmin();

    window.scrollTo(0, 0);
}

function updateNavbar() {
    document.getElementById("loginLink").hidden = !!currentUser;
    document.getElementById("registerLink").hidden = !!currentUser;
    document.getElementById("logoutLink").hidden = !currentUser;
    document.getElementById("dashboardLink").hidden = !currentUser;
    document.getElementById("adminLink").hidden =
        currentUser?.role !== "admin";
}

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    token = null;
    currentUser = null;

    updateNavbar();
    showPage("home");
}

function saveSession(result) {
    token = result.token;
    currentUser = result.user;

    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(currentUser));
    updateNavbar();
}

function formatDate(date) {
    return new Date(date).toLocaleDateString();
}

function showError(error) {
    showToast(error.message, "warning");
}

let toastTimer;

function showToast(message, type = "success") {
    const toast = document.getElementById("toast");

    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.className = `toast ${type} visible`;
    toast.hidden = false;

    toastTimer = window.setTimeout(() => {
        toast.hidden = true;
        toast.className = "toast";
    }, 4000);
}

document.querySelectorAll(".password-toggle").forEach(button => {
    const input = document.getElementById(button.getAttribute("aria-controls"));
    const wrapper = button.closest(".password-input-wrap");

    button.addEventListener("click", () => {
        const showPassword = input.type === "password";
        input.type = showPassword ? "text" : "password";
        button.setAttribute("aria-label", showPassword ? "Hide password" : "Show password");
        button.setAttribute("aria-pressed", String(showPassword));
        wrapper.classList.toggle("is-visible", showPassword);
    });

    input.form.addEventListener("reset", () => {
        input.type = "password";
        button.setAttribute("aria-label", "Show password");
        button.setAttribute("aria-pressed", "false");
        wrapper.classList.remove("is-visible");
    });
});


// REGISTER

document.getElementById("registerForm").addEventListener("submit", async e => {
    e.preventDefault();

    try {
        const result = await request("/auth/register", "POST", {
            name: document.getElementById("regName").value.trim(),
            email: document.getElementById("regEmail").value.trim(),
            password: document.getElementById("regPassword").value
        });

        saveSession(result);
        e.target.reset();
        showToast(result.message);
        showPage(currentUser.role === "admin" ? "admin" : "dashboard");

    } catch (error) {
        showError(error);
    }
});


// LOGIN

document.getElementById("loginForm").addEventListener("submit", async e => {
    e.preventDefault();

    try {
        const result = await request("/auth/login", "POST", {
            email: document.getElementById("loginEmail").value.trim(),
            password: document.getElementById("loginPassword").value
        });

        saveSession(result);
        e.target.reset();

        showToast("Login successful!");

        showPage(currentUser.role === "admin" ? "admin" : "dashboard");

    } catch (error) {
        showError(error);
    }
});


// DISPLAY ITEMS

async function loadItems() {
    const list = document.getElementById("itemsList");
    list.innerHTML = "<p>Loading items...</p>";

    try {
        const params = new URLSearchParams();

        const search = document.getElementById("searchInput").value;
        const category = document.getElementById("categoryFilter").value;
        const type = document.getElementById("typeFilter").value;
        const location = document.getElementById("locationFilter").value;
        const sort = document.getElementById("sortFilter").value;

        if (search) params.set("search", search);
        if (category) params.set("category", category);
        if (type) params.set("type", type);
        if (location) params.set("location", location);
        params.set("sort", sort);

        const result = await request("/items?" + params.toString());

        displayItems(result, list, true);

    } catch (error) {
        list.innerHTML = `<p class="empty">${escapeHTML(error.message)}</p>`;
    }
}

function displayItems(items, container, allowClaim = false, allowAdminActions = false) {
    if (!items.length) {
        container.innerHTML = '<p class="empty">No items found.</p>';
        return;
    }

    container.innerHTML = items.map(item => {
        const isOwnItem = currentUser && item.user?._id === currentUser.id;

        return `
            <div class="item-card">

                ${item.imageUrl
                    ? `<img src="${escapeHTML(item.imageUrl)}" alt="Item image" onerror="this.style.display='none'">`
                    : ""}

                <div class="item-content">

                    <span class="status">${escapeHTML(item.type)}</span>

                    <h3>${escapeHTML(item.name)}</h3>

                    <p>${escapeHTML(item.description)}</p>
                    <p>Category: ${escapeHTML(item.category)}</p>
                    <p>Location: ${escapeHTML(item.location)}</p>
                    <p>Date: ${formatDate(item.date)}</p>
                    <p>Status: ${escapeHTML(item.status)}</p>

                    ${allowClaim && currentUser && !isOwnItem && item.status === "Open"
                        ? `<button data-item-id="${escapeHTML(item._id)}" data-item-name="${escapeHTML(item.name)}" onclick="submitClaim(this.dataset.itemId, this.dataset.itemName)">Claim Item</button>`
                        : ""}

                    ${allowClaim && !currentUser && item.status === "Open"
                        ? `<button onclick="showPage('login')">Login to Claim</button>`
                        : ""}

                    ${allowClaim && item.status !== "Open"
                        ? '<p class="item-note">Claims are closed because this item has been reunited.</p>'
                        : ""}

                    ${allowAdminActions ? `
                        <div class="item-actions">
                            <button class="danger" data-item-id="${escapeHTML(item._id)}" data-item-name="${escapeHTML(item.name)}" onclick="deleteItem(this.dataset.itemId, this.dataset.itemName)">Delete</button>
                            ${item.status === "Open"
                                ? `<button data-item-id="${escapeHTML(item._id)}" onclick="updateItemStatus(this.dataset.itemId, 'Reunited')">Mark Reunited</button>`
                                : ""}
                        </div>
                    ` : ""}
                </div>
            </div>
        `;
    }).join("");
}


// SUBMIT ITEM

document.getElementById("itemForm").addEventListener("submit", async e => {
    e.preventDefault();

    try {
        await request("/items", "POST", {
            name: document.getElementById("itemName").value.trim(),
            type: document.getElementById("itemType").value,
            category: document.getElementById("itemCategory").value,
            description: document.getElementById("itemDescription").value.trim(),
            location: document.getElementById("itemLocation").value.trim(),
            date: document.getElementById("itemDate").value,
            imageUrl: document.getElementById("itemImage").value.trim()
        });

        showToast("Item reported successfully.");

        e.target.reset();
        showPage("dashboard");

    } catch (error) {
        showError(error);
    }
});


// CLAIM ITEM

function submitClaim(itemId, itemName) {
    currentClaimItemId = itemId;
    document.getElementById("claimDialogItem").textContent = itemName;
    document.getElementById("claimMessage").value = "";
    document.getElementById("claimDialog").showModal();
    document.getElementById("claimMessage").focus();
}

document.getElementById("cancelClaim").addEventListener("click", () => {
    document.getElementById("claimDialog").close();
});

document.getElementById("claimDialog").addEventListener("close", () => {
    currentClaimItemId = null;
    document.getElementById("claimForm").reset();
});

document.getElementById("claimForm").addEventListener("submit", async e => {
    e.preventDefault();
    const submitButton = document.getElementById("submitClaimButton");
    const message = document.getElementById("claimMessage").value.trim();

    if (!currentClaimItemId || !message) return;

    submitButton.disabled = true;
    try {
        await request("/claims", "POST", {
            itemId: currentClaimItemId,
            message
        });

        document.getElementById("claimDialog").close();
        showToast("Claim submitted. You can review it in Dashboard under My Claims.");
        await loadDashboard();

    } catch (error) {
        showError(error);
    } finally {
        submitButton.disabled = false;
    }
});


// USER DASHBOARD

async function loadDashboard() {
    try {
        const items = await request("/items/mine");
        const claims = await request("/claims/mine");

        document.getElementById("myItemCount").textContent = items.length;
        document.getElementById("myClaimCount").textContent = claims.length;

        const myItems = document.getElementById("myItems");

        displayItems(items, myItems, false);

        document.getElementById("myClaims").innerHTML = claims.length
            ? claims.map(claim => `
                <div class="claim-row">
                    <h3>${escapeHTML(claim.item?.name || "Item unavailable")}</h3>
                    <p><strong>Proof you sent:</strong></p>
                    <p class="claim-proof">${escapeHTML(claim.message)}</p>
                    <p>Status: <span class="status">${escapeHTML(claim.status)}</span></p>
                    <p>Submitted: ${formatDate(claim.createdAt)}</p>
                </div>
            `).join("")
            : '<p class="empty">You have not submitted any claims.</p>';

    } catch (error) {
        showError(error);
    }
}


// ADMIN DASHBOARD

async function loadAdmin() {
    try {
        const stats = await request("/admin/stats");
        const items = await request("/items");
        const claims = await request("/admin/claims");

        document.getElementById("totalItems").textContent = stats.totalItems;
        document.getElementById("totalUsers").textContent = stats.totalUsers;
        document.getElementById("totalClaims").textContent = stats.totalClaims;
        document.getElementById("pendingClaims").textContent = stats.pendingClaims;

        displayItems(items, document.getElementById("adminItems"), false, true);

        document.getElementById("adminClaims").innerHTML = claims.length
            ? claims.map(claim => `
                <div class="claim-row">
                    <h3>${escapeHTML(claim.item?.name || "Item unavailable")}</h3>
                    <p>Claimed by: ${escapeHTML(claim.user?.name || "Unknown")}</p>
                    <p>Email: ${escapeHTML(claim.user?.email || "")}</p>
                    <p>Message: ${escapeHTML(claim.message)}</p>
                    <p>Status: ${escapeHTML(claim.status)}</p>

                    ${claim.status === "Pending" ? `
                        <button onclick="updateClaim('${claim._id}', 'Approved')">Approve</button>
                        <button class="danger" onclick="updateClaim('${claim._id}', 'Rejected')">Reject</button>
                    ` : ""}
                </div>
            `).join("")
            : '<p class="empty">No claims submitted.</p>';

    } catch (error) {
        showError(error);
    }
}


// ADMIN ACTIONS

function deleteItem(id, itemName) {
    currentDeleteItemId = id;
    document.getElementById("deleteDialogItem").textContent = itemName;
    document.getElementById("deleteDialog").showModal();
}

document.getElementById("cancelDelete").addEventListener("click", () => {
    document.getElementById("deleteDialog").close();
});

document.getElementById("deleteDialog").addEventListener("close", () => {
    currentDeleteItemId = null;
    document.getElementById("deleteForm").reset();
});

document.getElementById("deleteForm").addEventListener("submit", async e => {
    e.preventDefault();
    const deleteButton = document.getElementById("confirmDelete");

    if (!currentDeleteItemId) return;

    deleteButton.disabled = true;
    try {
        await request("/items/" + currentDeleteItemId, "DELETE");
        document.getElementById("deleteDialog").close();
        showToast("Item deleted.");
        await loadAdmin();
    } catch (error) {
        showError(error);
    } finally {
        deleteButton.disabled = false;
    }
});

async function updateItemStatus(id, status) {
    try {
        await request("/items/" + id, "PUT", { status });
        showToast("Item status updated.");
        loadAdmin();
    } catch (error) {
        showError(error);
    }
}

async function updateClaim(id, status) {
    try {
        await request("/admin/claims/" + id, "PUT", { status });
        showToast("Claim updated.");
        loadAdmin();
    } catch (error) {
        showError(error);
    }
}


// SEARCH AND FILTER EVENTS

document.getElementById("searchInput").addEventListener("keydown", e => {
    if (e.key === "Enter") loadItems();
});

document.getElementById("categoryFilter").addEventListener("change", loadItems);
document.getElementById("typeFilter").addEventListener("change", loadItems);
document.getElementById("sortFilter").addEventListener("change", loadItems);
document.getElementById("locationFilter").addEventListener("keydown", e => {
    if (e.key === "Enter") loadItems();
});


// INITIAL PAGE LOAD

async function initialize() {
    if (token) {
        try {
            const result = await request("/auth/me");
            currentUser = result.user;
            localStorage.setItem("user", JSON.stringify(currentUser));
        } catch (error) {
            token = null;
            currentUser = null;
            localStorage.removeItem("token");
            localStorage.removeItem("user");
        }
    }

    updateNavbar();
    showPage("home");
}

initialize();
