import axios from 'axios';
import apiClient from '@/api/apiClient';

export interface ContactFormPayload {
  name: string;
  email: string;
  phone: string;
  comments: string;
}

export function getContactErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error) || !error.response?.data) {
    return fallback;
  }
  const data = error.response.data as Record<string, unknown>;
  if (typeof data.message === 'string') {
    return data.message;
  }
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    if (Array.isArray(val) && val.length) {
      return `${firstKey}: ${String(val[0])}`;
    }
    if (typeof val === 'string') {
      return val;
    }
  }
  return fallback;
}

export const submitContactForm = async (payload: ContactFormPayload): Promise<string> => {
  const response = await apiClient.post('contact/', {
    name: payload.name.trim(),
    email: payload.email.trim().toLowerCase(),
    phone: payload.phone.trim(),
    comments: payload.comments.trim(),
  });
  return (
    (response.data as { message?: string }).message ||
    'Thank you. Your request has been submitted successfully.'
  );
};
