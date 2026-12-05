export const baseUrl =
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV
        ? "http://localhost:3000"
        : "https://chat-app-mern-backend-silk.vercel.app");