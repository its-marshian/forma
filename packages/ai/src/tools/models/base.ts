import { tool, type Tool } from 'ai';
import type { ComponentType } from 'react';
import { type z } from 'zod';

export interface ToolIcon {
    className?: string;
}

export abstract class BaseTool {
    static readonly toolName: string;
    static readonly description: string;
    static readonly parameters: z.ZodSchema;
    static readonly icon: ComponentType<ToolIcon>;
    /** Optional: how this tool's result is shown to the model (e.g. with images). */
    static readonly toModelOutput?: Tool['toModelOutput'];

    /**
     * Get the AI SDK tool definition
     */
    static getAITool() {
        return tool({
            description: this.description,
            inputSchema: this.parameters,
            toModelOutput: this.toModelOutput,
        });
    }

    /**
     * Generate a dynamic label for the tool call based on input parameters
     */
    static getLabel(input?: unknown): string {
        return this.toolName;
    }
}