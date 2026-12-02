
import { User } from "../types";

const API_BASE_URL = "https://ai-meeting-tracker-otok.onrender.com/api";
const STORAGE_KEY = "ai_tracker_auth_user";
const TOKEN_KEY = "ai_tracker_access_token";

interface BackendUser {
  id: number;
  name: string;
  email: string;
  created_at?: string;
}

interface AuthResponse {
  access_token: string;
  token_type: string;
  user: BackendUser;
}

function formatUser(data: BackendUser): User {
  return {
    id: String(data.id),
    full_name: data.name,
    email: data.email,
    created_at: data.created_at,
  };
}

function saveSession(user: User, token: string) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  localStorage.setItem(TOKEN_KEY, token);
}

async function getErrorMessage(response: Response): Promise<string> {
  try {
    const data = await response.json();
    return data.detail || "Something went wrong. Please try again.";
  } catch {
    return "Server error. Please try again.";
  }
}

export async function getCurrentUser(): Promise<User | null> {
  const stored = localStorage.getItem(STORAGE_KEY);

  if (!stored) return null;

  try {
    return JSON.parse(stored) as User;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export async function signIn(
  email: string,
  password?: string
): Promise<{ success: boolean; user?: User; error?: string }> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password: password || "",
      }),
    });

    if (!response.ok) {
      return {
        success: false,
        error: await getErrorMessage(response),
      };
    }

    const data: AuthResponse = await response.json();
    const user = formatUser(data.user);

    saveSession(user, data.access_token);

    return { success: true, user };
  } catch {
    return {
      success: false,
      error: "Cannot connect to backend. Please check whether the server is running.",
    };
  }
}

export async function signUp(
  fullName: string,
  email: string,
  password?: string
): Promise<{ success: boolean; user?: User; error?: string }> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password: password || "",
      }),
    });

    if (!response.ok) {
      return {
        success: false,
        error: await getErrorMessage(response),
      };
    }

    const data: BackendUser = await response.json();
    const user = formatUser(data);

    // Signup creates the account. Login separately to obtain a JWT.
    const loginResult = await signIn(email, password);

    if (!loginResult.success) {
      return {
        success: true,
        user,
      };
    }

    return loginResult;
  } catch {
    return {
      success: false,
      error: "Cannot connect to backend. Please check whether the server is running.",
    };
  }
}

export async function signInWithGoogle(): Promise<{
  success: boolean;
  user?: User;
  message?: string;
}> {
  return {
    success: false,
    message: "Google sign-in is not connected to the backend yet.",
  };
}

export async function signOut(): Promise<void> {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(TOKEN_KEY);
}

export async function requestPasswordReset(
  email: string
): Promise<{ success: boolean; message: string }> {
  return {
    success: false,
    message: "Password reset is not connected to the backend yet.",
  };
}
