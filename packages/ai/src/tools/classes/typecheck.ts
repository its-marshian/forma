import { RouterType } from '@onlook/models';
import { Icons } from '@onlook/ui/icons';
import type { EditorEngine } from '@onlook/web-client/src/components/store/editor/engine';
import { z } from 'zod';
import { ClientTool } from '../models/client';
import { BRANCH_ID_SCHEMA } from '../shared/type';
import { NATIVE_HTML_CHECK_COMMAND, nativeHtmlError, TYPECHECK_COMMAND } from './typecheck-commands';

export class TypecheckTool extends ClientTool {
    static readonly toolName = 'typecheck';
    static readonly description = 'Run TypeScript type checking (and, in mobile apps, a check for HTML elements that break on phones). Use after code edits, when type changes are suspected.';
    static readonly parameters = z.object({
        branchId: BRANCH_ID_SCHEMA,
    });
    static readonly icon = Icons.MagnifyingGlass;

    async handle(
        args: z.infer<typeof TypecheckTool.parameters>,
        editorEngine: EditorEngine,
    ): Promise<{
        success: boolean;
        error?: string;
    }> {
        try {
            const sandbox = editorEngine.branches.getSandboxById(args.branchId);
            if (!sandbox) {
                return {
                    success: false,
                    error: `Sandbox not found for branch ID: ${args.branchId}`
                };
            }

            const result = await sandbox.session.runCommand(TYPECHECK_COMMAND);
            const typeErrors = result.success
                ? null
                : result.error || result.output || 'Typecheck failed with unknown error';

            // Mobile apps: HTML elements pass the type check but break on phones.
            let nativeErrors: string | null = null;
            if (sandbox.routerConfig?.type === RouterType.EXPO) {
                const check = await sandbox.session.runCommand(NATIVE_HTML_CHECK_COMMAND);
                nativeErrors = nativeHtmlError(check.output ?? '');
            }

            const errors = [typeErrors, nativeErrors].filter(Boolean).join('\n\n');
            return errors ? { success: false, error: errors } : { success: true };
        } catch (error: any) {
            return {
                success: false,
                error: error.message || error.toString()
            };
        }
    }
    static getLabel(input?: z.infer<typeof TypecheckTool.parameters>): string {
        return 'Checking types';
    }
}