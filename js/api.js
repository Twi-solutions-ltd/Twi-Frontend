
const API_BASE_URL = "https://twi-project.onrender.com";

async function apiRequest(path, options = {}) {
    const { auth = false, ...init } = options;

    const headers = {
        "Content-Type": "application/json",
        ...init.headers
    };

    if (auth) {
        const token = sessionStorage.getItem("twi_token");

        if (!token) {
            throw new Error("Please log in");
        }

        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(API_BASE_URL + path, {
        ...init,
        headers
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
        const error = new Error(data.message || "Request failed");
        error.status = response.status;
        throw error;
    }

    return data;
}

const postAuth = (path, body) => apiRequest(path, {
    method: "POST",
    body: JSON.stringify(body)
});
