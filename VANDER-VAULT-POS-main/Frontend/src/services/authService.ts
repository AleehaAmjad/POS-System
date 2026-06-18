import axios from 'axios';
import apiClient from '@/api/apiClient';
import { User, UserRole } from '@/context/AuthContext';

export interface AuthResponse {
  user: User;
  token: string;
}

type ApiErrorBody = {
  detail?: string | { detail?: string; message?: string };
  message?: string;
};

export function getLoginErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error) || !error.response?.data) {
    return 'Unable to sign in. Please try again.';
  }
  const data = error.response.data as ApiErrorBody;
  if (typeof data.message === 'string' && data.message) {
    return data.message;
  }
  const detail = data.detail;
  if (typeof detail === 'object' && detail !== null) {
    const nested = detail as { detail?: string; message?: string };
    if (typeof nested.message === 'string' && nested.message) {
      return nested.message;
    }
    if (nested.detail === 'email_not_found') {
      return 'No account found with this email address.';
    }
    if (nested.detail === 'invalid_password') {
      return 'Incorrect password. Please try again or use Forgot Password.';
    }
  }
  if (typeof detail === 'string') {
    if (detail === 'email_not_found') {
      return 'No account found with this email address.';
    }
    if (detail === 'invalid_password') {
      return 'Incorrect password. Please try again or use Forgot Password.';
    }
    if (detail === 'invalid_credentials') {
      return 'Please enter your email and password.';
    }
  }
  return 'Unable to sign in. Please check your email and password.';
}

export const login = async (username: string, password: string): Promise<AuthResponse> => {
  const response = await apiClient.post('users/login/', { username, password });
  const { access } = response.data;

  localStorage.setItem('token', access);

  const userResponse = await apiClient.get('users/me/', {
    headers: { Authorization: `Bearer ${access}` },
  });

  const userData = userResponse.data;
  const user: User = {
    id: userData.id.toString(),
    name: `${userData.first_name} ${userData.last_name}`.trim() || userData.username,
    email: userData.email,
    role: userData.role as UserRole,
    avatar: userData.profile_image,
  };

  return { user, token: access };
};

export const register = async (
  name: string,
  email: string,
  password: string,
): Promise<AuthResponse> => {
  const names = name.split(' ');
  const first_name = names[0];
  const last_name = names.slice(1).join(' ');

  await apiClient.post('users/register/', {
    username: email.trim().toLowerCase(),
    email: email.trim().toLowerCase(),
    password,
    first_name,
    last_name,
  });

  return login(email, password);
};

export function getPasswordResetErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error) || !error.response?.data) {
    return 'Unable to send reset link. Please try again.';
  }
  const data = error.response.data as ApiErrorBody;
  if (typeof data.message === 'string' && data.message) {
    return data.message;
  }
  const detail = data.detail;
  if (detail === 'email_not_found') {
    return 'No account found with this email address.';
  }
  if (typeof detail === 'object' && detail !== null && typeof detail.message === 'string') {
    return detail.message;
  }
  return 'Unable to send reset link. Please try again.';
}

export const requestPasswordReset = async (email: string): Promise<string> => {
  const response = await apiClient.post('users/password-reset/', {
    email: email.trim().toLowerCase(),
  });
  return (
    (response.data as { message?: string }).message ||
    'Password reset email sent successfully.'
  );
};

export const confirmPasswordReset = async (
  uid: string,
  token: string,
  newPassword: string,
): Promise<string> => {
  const response = await apiClient.post('users/password-reset/confirm/', {
    uid,
    token,
    new_password: newPassword,
  });
  return (
    (response.data as { message?: string }).message ||
    'Your password has been reset. You can sign in now.'
  );
};
