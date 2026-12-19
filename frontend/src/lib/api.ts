export let API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"

interface FetchOptions extends RequestInit {
  timeout?: number
}

export async function fetchApi(
  endpoint: string,
  options: FetchOptions = {}
) {
  const { timeout = 15000, ...customOptions } = options

  // Get authentication token
  let token: string | null = null

  if (typeof window !== "undefined") {
    token =
      localStorage.getItem("token") ||
      sessionStorage.getItem("token")
  }

  // Default headers
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(customOptions.headers as Record<string, string>),
  }

  // Add JWT token
  if (token) {
    headers["Authorization"] = `Bearer ${token}`
  }

  // Let the browser automatically set multipart/form-data boundary
  if (customOptions.body instanceof FormData) {
    delete headers["Content-Type"]
  }

  const config: RequestInit = {
    ...customOptions,
    headers,
  }

  // Request timeout
  const controller = new AbortController()

  const timeoutId = setTimeout(() => {
    controller.abort()
  }, timeout)

  config.signal = controller.signal

  // Build final API URL
  const url = endpoint.startsWith("http")
    ? endpoint
    : `${API_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`

  console.log("[API REQUEST]")
  console.log("API URL:", API_URL)
  console.log("Endpoint:", endpoint)
  console.log("Full URL:", url)
  console.log("Method:", config.method || "GET")

  try {
    const response = await fetch(url, config)

    clearTimeout(timeoutId)

    // Session expired
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("token")
        localStorage.removeItem("user")

        sessionStorage.removeItem("token")
        sessionStorage.removeItem("user")

        window.location.href = "/login"
      }

      throw new Error("Session expired. Please log in again.")
    }

    // Handle API errors
    if (!response.ok) {
      let errorData: any = null

      try {
        errorData = await response.json()
      } catch {
        throw new Error(
          `Error: ${response.status} ${response.statusText}`
        )
      }

      let errorMessage = `Error: ${response.status}`

      if (errorData) {
        // FastAPI detail
        if (errorData.detail) {
          if (typeof errorData.detail === "string") {
            errorMessage = errorData.detail
          } else if (Array.isArray(errorData.detail)) {
            const messages = errorData.detail.map((err: any) => {
              if (err.loc && err.loc.length > 1) {
                return `${err.loc[err.loc.length - 1]}: ${
                  err.msg || "Validation error"
                }`
              }

              return err.msg || "Validation error"
            })

            errorMessage = messages.join(", ")
          } else if (typeof errorData.detail === "object") {
            errorMessage =
              errorData.detail.message ||
              JSON.stringify(errorData.detail)
          }
        }

        // Generic message
        else if (errorData.message) {
          errorMessage = errorData.message
        }

        // String response
        else if (typeof errorData === "string") {
          errorMessage = errorData
        }
      }

      throw new Error(errorMessage)
    }

    // No content
    if (response.status === 204) {
      return null
    }

    // Parse JSON response
    const data = await response.json()

    return data
  } catch (error: any) {
    clearTimeout(timeoutId)

    // Request timeout
    if (error?.name === "AbortError") {
      throw new Error("Request timed out. Please try again.")
    }

    // Network connection failure
    if (
      error?.message === "Failed to fetch" ||
      error?.message ===
        "NetworkError when attempting to fetch resource." ||
      error?.name === "TypeError"
    ) {
      throw new Error("Unable to connect to server. Please check your network or try again later.")
    }

    throw error
  }
}
