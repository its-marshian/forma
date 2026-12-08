import { Icons } from '@onlook/ui/icons';
import type { EditorEngine } from '@onlook/web-client/src/components/store/editor/engine';
import { z } from 'zod';
import { ONLOOK_INSTRUCTIONS } from '../../prompt/constants';
import { ClientTool } from '../models/client';

export class OnlookInstructionsTool extends ClientTool {
    static readonly toolName = 'onlook_instructions';
    static readonly description = 'Get instructions for how Lathe works, to help the user use it';
    static readonly parameters = z.object({});
    static readonly icon = Icons.LatheLogo;

    async handle(_input: z.infer<typeof OnlookInstructionsTool.parameters>, _editorEngine: EditorEngine): Promise<string> {
        return ONLOOK_INSTRUCTIONS;
    }

    static getLabel(input?: z.infer<typeof OnlookInstructionsTool.parameters>): string {
        return 'Reading Lathe instructions';
    }
}