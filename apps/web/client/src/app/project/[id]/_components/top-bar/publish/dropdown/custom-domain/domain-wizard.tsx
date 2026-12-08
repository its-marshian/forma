import { useStateManager } from '@/components/store/state';
import {
    DomainVerificationProvider,
    useDomainVerification,
    VerificationState,
} from '@/components/ui/settings-modal/domain/custom/use-domain-verification';
import { transKeys } from '@/i18n/keys';
import type { VerificationRecord } from '@onlook/models';
import { Button } from '@onlook/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@onlook/ui/dialog';
import { Icons } from '@onlook/ui/icons';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { trackJourney } from '@/utils/analytics/journey';
import { useEffect, useState } from 'react';
import { useCustomDomainContext } from './provider';

type Step = 'upgrade' | 'domain' | 'records' | 'done';
const STEPS = ['domain', 'records', 'done'] as const satisfies readonly Step[];

/**
 * Simple mode's custom domain (plan 2B item 8): the same verification as Settings → Domain, as
 * three plain steps: which domain, what to add where you bought it, and done.
 */
export const DomainWizard = ({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
            {open && (
                <DomainVerificationProvider>
                    <WizardBody onClose={() => onOpenChange(false)} />
                </DomainVerificationProvider>
            )}
        </DialogContent>
    </Dialog>
);

const WizardBody = observer(({ onClose }: { onClose: () => void }) => {
    const t = useTranslations();
    const { isPro, publish, isDeploying } = useCustomDomainContext();
    const stateManager = useStateManager();
    const {
        domainInput,
        setDomainInput,
        verification,
        verificationState,
        error,
        createVerificationRequest,
        removeVerificationRequest,
        verifyVerificationRequest,
    } = useDomainVerification();

    const step: Step = !isPro
        ? 'upgrade'
        : verificationState === VerificationState.VERIFIED
          ? 'done'
          : verificationState === VerificationState.VERIFICATION_CREATED || verificationState === VerificationState.VERIFYING
            ? 'records'
            : 'domain';
    // The wizard body only mounts while open, so each step is counted once per visit.
    useEffect(() => {
        trackJourney('domain_wizard_step', { step });
    }, [step]);
    const busy =
        verificationState === VerificationState.CREATING_VERIFICATION || verificationState === VerificationState.VERIFYING;

    const records: VerificationRecord[] = [verification?.txtRecord, ...(verification?.aRecords ?? [])].filter(
        (record): record is VerificationRecord => !!record,
    );

    return (
        <div className="flex flex-col gap-5">
            <DialogHeader>
                <DialogTitle>{t(transKeys.editor.domainWizard.title)}</DialogTitle>
                <DialogDescription>{t(transKeys.editor.domainWizard.description)}</DialogDescription>
            </DialogHeader>

            {step !== 'upgrade' && (
                <ol className="flex items-center gap-2 text-mini">
                    {STEPS.map((item, index) => {
                        const current = (STEPS as readonly Step[]).indexOf(step);
                        return (
                            <li
                                key={item}
                                className={cn(
                                    'flex items-center gap-1.5',
                                    index === current ? 'text-foreground-primary' : 'text-foreground-tertiary',
                                )}
                            >
                                <span
                                    className={cn(
                                        'flex h-5 w-5 items-center justify-center rounded-full border text-micro',
                                        index < current && 'border-straw-400 bg-straw-400 text-black',
                                        index === current && 'border-foreground-primary',
                                    )}
                                >
                                    {index < current ? <Icons.Check className="h-3 w-3" /> : index + 1}
                                </span>
                                {t(transKeys.editor.domainWizard.steps[item])}
                                {index < STEPS.length - 1 && <span className="mx-1 h-px w-6 bg-border" />}
                            </li>
                        );
                    })}
                </ol>
            )}

            {step === 'upgrade' && (
                <div className="flex flex-col gap-3">
                    <p className="text-small text-foreground-secondary">{t(transKeys.editor.domainWizard.upgrade)}</p>
                    <Button
                        onClick={() => {
                            onClose();
                            stateManager.isSubscriptionModalOpen = true;
                        }}
                    >
                        {t(transKeys.editor.domainWizard.upgradeButton)}
                    </Button>
                </div>
            )}

            {step === 'domain' && (
                <div className="flex flex-col gap-3">
                    <label className="flex flex-col gap-1.5">
                        <span className="text-small text-foreground-primary">{t(transKeys.editor.domainWizard.domainLabel)}</span>
                        <input
                            value={domainInput}
                            onChange={(e) => setDomainInput(e.target.value.trim().toLowerCase())}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && domainInput && !busy) void createVerificationRequest();
                            }}
                            placeholder="mybakery.com"
                            spellCheck={false}
                            className="h-9 rounded-md border border-border bg-background-secondary px-2.5 text-small outline-none focus:border-foreground-tertiary"
                        />
                    </label>
                    <p className="text-mini text-foreground-tertiary">{t(transKeys.editor.domainWizard.domainHint)}</p>
                    {error && <p className="text-mini text-amber-400">{t(transKeys.editor.domainWizard.domainFailed)}</p>}
                    <Button disabled={!domainInput || busy} onClick={() => void createVerificationRequest()}>
                        {busy && <Icons.LoadingSpinner className="mr-2 h-4 w-4 animate-spin" />}
                        {t(transKeys.editor.domainWizard.next)}
                    </Button>
                </div>
            )}

            {step === 'records' && (
                <div className="flex flex-col gap-3">
                    <p className="text-small text-foreground-secondary">
                        {t(transKeys.editor.domainWizard.recordsIntro, { domain: verification?.fullDomain ?? domainInput })}
                    </p>
                    <div className="overflow-hidden rounded-lg border border-border">
                        <div className="grid grid-cols-[4rem_1fr_1.6fr] gap-2 border-b border-border bg-background-secondary px-3 py-1.5 text-micro font-medium uppercase tracking-wide text-foreground-tertiary">
                            <span>{t(transKeys.editor.domainWizard.type)}</span>
                            <span>{t(transKeys.editor.domainWizard.name)}</span>
                            <span>{t(transKeys.editor.domainWizard.value)}</span>
                        </div>
                        {records.map((record, index) => (
                            <div
                                key={`${record.type}-${record.name}-${index}`}
                                className="grid grid-cols-[4rem_1fr_1.6fr] items-center gap-2 px-3 py-1.5 text-mini"
                            >
                                <span className="font-medium">{record.type}</span>
                                <CopyValue value={record.name} />
                                <CopyValue value={record.value} />
                            </div>
                        ))}
                    </div>
                    <p className="text-mini text-foreground-tertiary">{t(transKeys.editor.domainWizard.recordsHint)}</p>
                    {error && <p className="text-mini text-amber-400">{t(transKeys.editor.domainWizard.notYet)}</p>}
                    <div className="flex gap-2">
                        <Button variant="outline" disabled={busy} onClick={() => void removeVerificationRequest()}>
                            {t(transKeys.editor.domainWizard.back)}
                        </Button>
                        <Button className="flex-1" disabled={busy} onClick={() => void verifyVerificationRequest()}>
                            {busy && <Icons.LoadingSpinner className="mr-2 h-4 w-4 animate-spin" />}
                            {t(transKeys.editor.domainWizard.check)}
                        </Button>
                    </div>
                </div>
            )}

            {step === 'done' && (
                <div className="flex flex-col gap-3">
                    <p className="flex items-center gap-2 text-small text-foreground-primary">
                        <Icons.CheckCircled className="h-4 w-4 text-straw-400" />
                        {t(transKeys.editor.domainWizard.connected, { domain: verification?.fullDomain ?? domainInput })}
                    </p>
                    <Button
                        disabled={isDeploying}
                        onClick={() => {
                            void publish();
                            onClose();
                        }}
                    >
                        {t(transKeys.editor.domainWizard.publish)}
                    </Button>
                </div>
            )}
        </div>
    );
});

function CopyValue({ value }: { value: string }) {
    const [copied, setCopied] = useState(false);
    return (
        <button
            type="button"
            title={value}
            onClick={() => {
                void navigator.clipboard.writeText(value);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            }}
            className="group flex min-w-0 items-center gap-1 rounded px-1 py-0.5 text-left font-mono hover:bg-background-active"
        >
            <span className="truncate">{value}</span>
            {copied ? (
                <Icons.Check className="h-3 w-3 shrink-0 text-straw-400" />
            ) : (
                <Icons.Copy className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-100" />
            )}
        </button>
    );
}
