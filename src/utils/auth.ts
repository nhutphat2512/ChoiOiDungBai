export interface LoginCredentials {
  username: string;
  password: string;
}

export interface ValidationResult {
  valid: boolean;
  message?: string;
}

/**
 * Validates login credentials locally or before network dispatch
 */
export function validateAdminCredentials(credentials: LoginCredentials): ValidationResult {
  const user = credentials.username?.trim().toLowerCase();
  const pass = credentials.password?.trim();

  if (!user) {
    return { valid: false, message: 'Vui lòng nhập tài khoản.' };
  }

  if (!pass) {
    return { valid: false, message: 'Vui lòng nhập mật khẩu.' };
  }

  const validUsers = ['admin2512', 'admin'];
  if (!validUsers.includes(user)) return { valid: false, message: 'Tài khoản không hợp lệ.' };
  // Password verification belongs exclusively to the backend.

  return { valid: true };
}

/**
 * Validates password reset request
 */
export function validatePasswordReset(username: string, newPassword?: string): ValidationResult {
  const user = username?.trim().toLowerCase();
  if (!user) {
    return { valid: false, message: 'Vui lòng nhập tài khoản.' };
  }

  const validUsers = ['admin2512', 'admin'];
  if (!validUsers.includes(user)) {
    return { valid: false, message: 'Tài khoản không tồn tại trên hệ thống.' };
  }

  if (newPassword && newPassword.trim().length > 0 && newPassword.trim().length < 8) {
    return { valid: false, message: 'Mật khẩu mới phải có ít nhất 8 ký tự.' };
  }

  return { valid: true };
}

/**
 * Normalizes theme choice and prevents invalid values
 */
export function sanitizeTheme(val: unknown): 'light' | 'dark' {
  if (val === 'dark' || val === 'light') return val;
  return 'light';
}

/**
 * Normalizes language choice and prevents invalid values
 */
export function sanitizeLanguage(val: unknown): 'vi' | 'en' {
  if (val === 'en' || val === 'vi') return val;
  return 'vi';
}
