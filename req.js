const URL = "http://localhost:4000/api/auth/register";
const TOTAL_USERS = 100;
const CONCURRENCY = 5;

function buildPayload(index) {
    return {
        name: `usr${index}`,
        email: `usr${index}@gmail.com`,
        password: "123456",
        role: "USER",
        schoolCategory: "School_of_Engineering",
        phoneNumber: "07814955350",
        course: "B.Tech",
        batchFrom: "2024",
        batchTo: "2028",
        idCardUrl: "xxxxx"
    };
}

async function registerUser(index) {
    const payload = buildPayload(index);

    try {
        const response = await fetch(URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const text = await response.text();
        let data;
        try {
            data = JSON.parse(text);
        } catch {
            data = text;
        }

        if (!response.ok) {
            console.error(`[${index}] Failed (${response.status}):`, data);
            return { index, ok: false, status: response.status, data };
        }

        console.log(`[${index}] Created ${payload.name} (${payload.email}) -> ${response.status}`);
        return { index, ok: true, status: response.status, data };
    } catch (err) {
        console.error(`[${index}] Network error for ${payload.name}:`, err.message);
        return { index, ok: false, error: err.message };
    }
}

async function run() {
    const results = [];
    let nextIndex = 1;

    async function worker() {
        while (nextIndex <= TOTAL_USERS) {
            const current = nextIndex++;
            const result = await registerUser(current);
            results.push(result);
        }
    }

    const workers = Array.from({ length: CONCURRENCY }, () => worker());
    await Promise.all(workers);

    const successCount = results.filter((r) => r.ok).length;
    console.log(`\nDone. Succeeded: ${successCount}/${TOTAL_USERS}`);
}

run();