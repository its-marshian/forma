import { transKeys } from '@/i18n/keys';
import { useTranslations } from 'next-intl';
import { DeploymentStatus } from "@onlook/models";
import { timeAgo } from "@onlook/utility";
import { ActionSection } from "./action";
import { NoCustomDomain } from "./no-domain";
import { useCustomDomainContext } from "./provider";

export const DomainSection = () => {
    const t = useTranslations();
    const { isPro, customDomain, deployment, isDeploying } = useCustomDomainContext();

    if (!customDomain) {
        return 'Something went wrong';
    }

    if (!isPro) {
        return <NoCustomDomain />
    }

    return (
        <>
            <div className="flex items-center w-full">
                <h3 className="">
                    {t(transKeys.settingsModal.domain.customTitle)}
                </h3>
                {deployment && deployment?.status === DeploymentStatus.COMPLETED && (
                    <div className="ml-auto flex items-center gap-2">
                        <p className="text-green-300">{t(transKeys.editor.publish.status.live)}</p>
                        <p>•</p>
                        <p>{t(transKeys.editor.publish.status.updatedAgo, { time: timeAgo(deployment.updatedAt) })}</p>
                    </div>
                )}
                {deployment?.status === DeploymentStatus.FAILED && (
                    <div className="ml-auto flex items-center gap-2">
                        <p className="text-red-500">{t(transKeys.editor.publish.status.error)}</p>
                    </div>
                )}
                {deployment?.status === DeploymentStatus.CANCELLED && (
                    <div className="ml-auto flex items-center gap-2">
                        <p className="text-foreground-secondary">{t(transKeys.editor.publish.status.cancelled)}</p>
                    </div>
                )}
                {isDeploying && (
                    <div className="ml-auto flex items-center gap-2">
                        <p className="">{t(transKeys.editor.publish.status.updating)}</p>
                    </div>
                )}
            </div>
            <ActionSection />
        </>
    );
};