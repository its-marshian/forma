'use server';

import { env } from '@/env';
import { Routes } from '@/utils/constants';
import { createClient } from '@/utils/supabase/server';
import { SEED_USER } from '@onlook/db';
import { SignInMethod } from '@onlook/models';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { api } from '~/trpc/server';

export async function login(provider: SignInMethod.GITHUB | SignInMethod.GOOGLE) {
    const supabase = await createClient();
    const origin = (await headers()).get('origin') ?? env.NEXT_PUBLIC_SITE_URL;
    const redirectTo = `${origin}${Routes.AUTH_CALLBACK}`;

    // If already session, redirect
    const {
        data: { session },
    } = await supabase.auth.getSession();
    if (session) {
        redirect(Routes.AUTH_REDIRECT);
    }

    // Start OAuth flow
    // Note: User object will be created in the auth callback route if it doesn't exist
    const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
            redirectTo,
        },
    });

    if (error) {
        redirect('/error');
    }

    redirect(data.url);
}

export async function devLogin() {
    if (env.NODE_ENV !== 'development') {
        throw new Error('Dev login is only available in development mode');
    }

    const supabase = await createClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (session) {
        redirect(Routes.AUTH_REDIRECT);
    }

    const { data, error } = await supabase.auth.signInWithPassword({
        email: SEED_USER.EMAIL,
        password: SEED_USER.PASSWORD,
    });

    if (error) {
        console.error('Error signing in with password:', error);
        throw new Error(error.message);
    }
    redirect(Routes.AUTH_REDIRECT);
}

const emailCredentials = z.object({
    email: z.string().trim().email(),
    password: z.string().min(8),
});

export type EmailAuthResult = { error: string } | { needsConfirmation: true };

/** Sign in with email + password. Redirects on success; returns an error message otherwise. */
export async function emailSignIn(email: string, password: string): Promise<EmailAuthResult> {
    const parsed = emailCredentials.safeParse({ email, password });
    if (!parsed.success) {
        return { error: 'Enter a valid email and a password of at least 8 characters.' };
    }
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) {
        return { error: error.message };
    }
    // OAuth users get their row in /auth/callback; password users get it here.
    await api.user.upsert({ id: data.user.id });
    redirect(Routes.AUTH_REDIRECT);
}

const signUpDetails = emailCredentials.extend({
    name: z.string().trim().min(1).max(100),
});

/**
 * Create an account with name, email and password. The name is stored in the Supabase user's
 * metadata, where the `users` row picks it up. If Supabase requires email confirmation, returns
 * `needsConfirmation` and the emailed link finishes sign-in via /auth/callback.
 */
export async function emailSignUp(name: string, email: string, password: string): Promise<EmailAuthResult> {
    const parsed = signUpDetails.safeParse({ name, email, password });
    if (!parsed.success) {
        return { error: 'Enter your name, a valid email and a password of at least 8 characters.' };
    }
    const supabase = await createClient();
    const origin = (await headers()).get('origin') ?? env.NEXT_PUBLIC_SITE_URL;
    const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
            data: { name: parsed.data.name },
            emailRedirectTo: `${origin}${Routes.AUTH_CALLBACK}`,
        },
    });
    if (error) {
        return { error: error.message };
    }
    if (!data.session) {
        return { needsConfirmation: true };
    }
    await api.user.upsert({ id: data.session.user.id });
    redirect(Routes.AUTH_REDIRECT);
}
