import type { EditorEngine } from '@/components/store/editor/engine';
import { buildApplyImprovementsPrompt, type Improvement } from '@onlook/ai';
import { RightPanelTab } from '@/components/store/editor/state';
import { ChatType } from '@onlook/models';

/**
 * Ask the AI to review the project's design. Runs in Ask mode, so it reads and looks but changes
 * nothing; it answers with a checklist of improvements (propose_improvements).
 */
export async function startDesignReview(editorEngine: EditorEngine, prompt: string): Promise<void> {
    editorEngine.state.rightPanelTab = RightPanelTab.CHAT;
    editorEngine.state.chatMode = ChatType.ASK;
    await editorEngine.chat.sendMessage(prompt, ChatType.ASK);
}

/** Apply the chosen improvements as a normal edit (undoable like any AI change). */
export async function applyImprovements(editorEngine: EditorEngine, chosen: Improvement[]): Promise<void> {
    if (!chosen.length) return;
    editorEngine.state.rightPanelTab = RightPanelTab.CHAT;
    editorEngine.state.chatMode = ChatType.EDIT;
    await editorEngine.chat.sendMessage(buildApplyImprovementsPrompt(chosen), ChatType.EDIT);
}
