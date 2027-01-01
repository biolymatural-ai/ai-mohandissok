/* eslint-disable */
export interface GoogleUser {
  id: string;
  name: string;
  email: string;
  picture: string;
  plan: string;
  points: number;
}

const STORAGE_KEY = 'mohandissok_user';

export const getCurrentGoogleUser = (): GoogleUser | null => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      return null;
    }
  }
  return null;
};

export const logoutGoogleUser = () => {
  localStorage.removeItem(STORAGE_KEY);
};

export const loginWithGoogleData = (email: string, name: string): GoogleUser => {
  const user: GoogleUser = {
    id: 'google_' + Math.random().toString(36).substr(2, 9),
    name: name,
    email: email,
    picture: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=2563eb&color=fff`,
    plan: 'Professional Architect',
    points: 1500
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  return user;
};

export const initGoogleIdentityServices = (onSuccess: (user: GoogleUser) => void) => {
  // In a real environment, this would initialize the Google GSI SDK.
  // For this demo, we'll just check if there's an existing session.
  const user = getCurrentGoogleUser();
  if (user) {
    onSuccess(user);
  }
};
