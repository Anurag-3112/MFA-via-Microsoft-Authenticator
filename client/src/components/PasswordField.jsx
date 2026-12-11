import { useId, useState } from 'react';

export function PasswordField({
  id,
  name = 'password',
  label = 'Password',
  value,
  onChange,
  autoComplete,
  enforceComplexity = false,
  enterKeyHint = 'done',
}) {
  const [showPassword, setShowPassword] = useState(false);
  const rulesId = useId();
  const errorId = useId();
  const warningId = useId();

  const describedBy = enforceComplexity ? rulesId : undefined;

  return (
    <div className="field">
      <label htmlFor={id}>
        {label} <span className="required-mark" aria-hidden="true">*</span>
      </label>

      {enforceComplexity && (
        <ul id={rulesId} className="rules-list">
          <li>At least 8 characters</li>
          <li>One uppercase and one lowercase letter</li>
          <li>One number and one special character</li>
        </ul>
      )}

      <div className="input-wrapper">
        <input
          type={showPassword ? 'text' : 'password'}
          id={id}
          name={name}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required
          minLength={enforceComplexity ? 8 : undefined}
          pattern={enforceComplexity ? '(?=.*\\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[\\W_]).{8,}' : undefined}
          enterKeyHint={enterKeyHint}
          aria-describedby={describedBy}
          data-error={errorId}
        />
        <button
          type="button"
          className="toggle-password-btn"
          aria-pressed={showPassword}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          aria-describedby={warningId}
          onClick={() => setShowPassword((prev) => !prev)}
        >
          {showPassword ? 'Hide' : 'Show'}
        </button>
        <span id={warningId} className="visually-hidden">
          Warning: this will display your password on the screen.
        </span>
      </div>

      <div id={errorId} className="error-msg">
        <span role="img" aria-label="Error">❌</span>{' '}
        {enforceComplexity
          ? "Password doesn't meet all the requirements listed above."
          : 'Please enter your password.'}
      </div>
    </div>
  );
}
