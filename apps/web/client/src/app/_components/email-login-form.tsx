'use client';

import { transKeys } from '@/i18n/keys';
import { LocalForageKeys } from '@/utils/constants';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';
import { Input } from '@onlook/ui/input';
import { Label } from '@onlook/ui/label';
import { cn } from '@onlook/ui/utils';
import localforage from 'localforage';
import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import { emailSignIn, emailSignUp } from '../login/actions';

const MIN_PASSWORD_LENGTH = 8;

/** Password input with a button that shows or hides what was typed. */
function PasswordInput({
    id,
    value,
    onChange,
    placeholder,
    autoComplete,
    showLabel,
    hideLabel,
}: {
    id: string;
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    autoComplete: string;
    showLabel: string;
    hideLabel: string;
}) {
    const [visible, setVisible] = useState(false);
    return (
        <div className="relative">
            <Input
                id={id}
                type={visible ? 'text' : 'password'}
                autoComplete={autoComplete}
                placeholder={placeholder}
                minLength={MIN_PASSWORD_LENGTH}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="pr-10"
                required
            />
            <button
                type="button"
                onClick={() => setVisible(!visible)}
                aria-label={visible ? hideLabel : showLabel}
                aria-pressed={visible}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-foreground-onlook hover:text-foreground-active transition-colors"
            >
                {visible ? <Icons.EyeClosed className="w-4 h-4" /> : <Icons.EyeOpen className="w-4 h-4" />}
            </button>
        </div>
    );
}

/** Email sign-in / sign-up. Used while GitHub/Google sign-in is turned off. */
export function EmailLoginForm({ className, returnUrl }: { className?: string; returnUrl?: string | null }) {
    const t = useTranslations();
    const keys = transKeys.welcome.login.emailForm;
    const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [checkEmail, setCheckEmail] = useState(false);

    const isSignUp = mode === 'signUp';
    const passwordsMismatch = isSignUp && confirmPassword.length > 0 && password !== confirmPassword;

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError(null);
        if (isSignUp && password !== confirmPassword) {
            setError(t(keys.passwordMismatch));
            return;
        }
        setSubmitting(true);
        try {
            if (returnUrl) {
                await localforage.setItem(LocalForageKeys.RETURN_URL, returnUrl);
            }
            // On success the action redirects, so a result only comes back on error or pending confirmation.
            const result = isSignUp
                ? await emailSignUp(name, email, password)
                : await emailSignIn(email, password);
            if ('error' in result) {
                setError(result.error);
            } else {
                setCheckEmail(true);
            }
        } finally {
            setSubmitting(false);
        }
    };

    if (checkEmail) {
        return <p className={cn('text-regular text-foreground-onlook', className)}>{t(keys.checkEmail)}</p>;
    }

    return (
        <form onSubmit={handleSubmit} className={cn('flex flex-col gap-3 w-full', className)}>
            {isSignUp && (
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="login-name">{t(keys.name)}</Label>
                    <Input
                        id="login-name"
                        autoComplete="name"
                        placeholder={t(keys.namePlaceholder)}
                        maxLength={100}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
                </div>
            )}
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="login-email">{t(keys.email)}</Label>
                <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder={t(keys.emailPlaceholder)}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />
            </div>
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="login-password">{t(keys.password)}</Label>
                <PasswordInput
                    id="login-password"
                    value={password}
                    onChange={setPassword}
                    placeholder={t(keys.passwordPlaceholder)}
                    autoComplete={isSignUp ? 'new-password' : 'current-password'}
                    showLabel={t(keys.showPassword)}
                    hideLabel={t(keys.hidePassword)}
                />
            </div>
            {isSignUp && (
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="login-confirm-password">{t(keys.confirmPassword)}</Label>
                    <PasswordInput
                        id="login-confirm-password"
                        value={confirmPassword}
                        onChange={setConfirmPassword}
                        placeholder={t(keys.confirmPasswordPlaceholder)}
                        autoComplete="new-password"
                        showLabel={t(keys.showPassword)}
                        hideLabel={t(keys.hidePassword)}
                    />
                    {passwordsMismatch && (
                        <p className="text-small text-red-400">{t(keys.passwordMismatch)}</p>
                    )}
                </div>
            )}
            {error && (
                <p role="alert" className="text-small text-red-400">
                    {error}
                </p>
            )}
            <Button type="submit" className="w-full text-small" disabled={submitting || passwordsMismatch}>
                {submitting && <Icons.LoadingSpinner className="w-4 h-4 mr-2 animate-spin" />}
                {isSignUp ? t(keys.signUp) : t(keys.signIn)}
            </Button>
            <button
                type="button"
                className="text-small text-foreground-onlook hover:text-foreground-active transition-colors"
                onClick={() => {
                    setMode(isSignUp ? 'signIn' : 'signUp');
                    setError(null);
                    setConfirmPassword('');
                }}
            >
                {isSignUp ? t(keys.switchToSignIn) : t(keys.switchToSignUp)}
            </button>
        </form>
    );
}
