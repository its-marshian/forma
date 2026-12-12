import { LatheWordmark } from '@/components/brand/lathe-wordmark';
import { ExternalRoutes, Routes } from '@/utils/constants';
import { CONTACT_EMAIL } from '@onlook/constants';
import { Icons } from '@onlook/ui/icons';
import { useRouter } from 'next/navigation';

const iconClass = 'w-6 h-6 text-foreground-secondary hover:text-foreground-primary transition-colors';

/** Only the profiles Lathe has; see `ExternalRoutes`. */
const SOCIALS = [
    { href: ExternalRoutes.X, title: 'Follow Lathe on X', icon: <Icons.SocialX className={iconClass} /> },
    { href: ExternalRoutes.LINKEDIN, title: 'Connect with Lathe on LinkedIn', icon: <Icons.SocialLinkedIn className={iconClass} /> },
    { href: ExternalRoutes.SUBSTACK, title: 'Subscribe to Lathe on Substack', icon: <Icons.SocialSubstack className={iconClass} /> },
    { href: ExternalRoutes.YOUTUBE, title: 'Watch Lathe on YouTube', icon: <Icons.SocialYoutube className={iconClass} /> },
    { href: ExternalRoutes.GITHUB, title: 'View Lathe on GitHub', icon: <Icons.GitHubLogo className="w-5.5 h-5.5 text-foreground-secondary hover:text-foreground-primary transition-colors" /> },
    { href: ExternalRoutes.DISCORD, title: 'Join the Lathe Discord community', icon: <Icons.DiscordLogo className={iconClass} /> },
].filter((social) => social.href);

export function Footer() {
    const router = useRouter();

    return (
        <footer className="w-full text-foreground-primary border-t border-foreground-primary/10 mt-24 pb-24">
            <div className="max-w-6xl mx-auto px-8 pt-16 pb-24 flex flex-col md:flex-row md:items-start gap-24">
                {/* Left: Logo */}
                <div
                    className="flex flex-col gap-8 cursor-pointer"
                    onClick={() => router.push('/')}
                >
                    <LatheWordmark className="text-xl" />
                </div>
                {/* Center: Links */}
                <div className="flex-1 flex flex-col md:flex-row gap-12 md:gap-12 justify-center">
                    <div>
                        <h3 className="text-regular-plus mb-4 text-foreground-primary">Company</h3>
                        <ul className="flex flex-col gap-4 text-regular text-foreground-secondary">
                            <li><a href={Routes.ABOUT} className="hover:underline">About</a></li>
                            {ExternalRoutes.DOCS && (
                                <li><a href={ExternalRoutes.DOCS} target="_blank" className="hover:underline" title="View Lathe documentation">Docs</a></li>
                            )}
                            <li><a href={Routes.FAQ} className="hover:underline" title="Frequently Asked Questions">FAQ</a></li>
                            {ExternalRoutes.BLOG && (
                                <li><a href={ExternalRoutes.BLOG} target="_blank" className="hover:underline" title="Read the Lathe blog">Blog</a></li>
                            )}
                            <li><a href={`mailto:${CONTACT_EMAIL}`} className="hover:underline" title="Contact Lathe">Contact</a></li>
                        </ul>
                    </div>
                    <div>
                        <h3 className="text-regular-plus mb-4 text-foreground-primary">Product</h3>
                        <ul className="flex flex-col gap-4 text-regular text-foreground-secondary">
                            <li><a href={Routes.PROJECTS} className="hover:underline" title="View your projects">My Projects</a></li>
                            <li><a href="/features" className="hover:underline" title="View Lathe features">Features</a></li>
                            <li><a href={Routes.FEATURES_AI} className="hover:underline" title="AI-powered design and building">AI</a></li>
                            <li><a href={Routes.FEATURES_AI_FRONTEND} className="hover:underline" title="AI that works with your components">AI for Frontend</a></li>
                            <li><a href={Routes.FEATURES_PROTOTYPE} className="hover:underline" title="Rapid prototyping features">Prototyping</a></li>
                            <li><a href={Routes.FEATURES_BUILDER} className="hover:underline" title="Visual builder tools">Visual Builder</a></li>
                            <li><a href="/pricing" className="hover:underline" title="View Lathe pricing">Pricing</a></li>
                        </ul>
                    </div>
                    <div>
                        <h3 className="text-regular-plus mb-4 text-foreground-primary">Workflows</h3>
                        <ul className="flex flex-col gap-4 text-regular text-foreground-secondary">
                            <li><a href={Routes.WORKFLOWS_CLAUDE_CODE} className="hover:underline" title="Use Lathe with Claude Code">Claude Code</a></li>
                            <li><a href={Routes.WORKFLOWS_VIBE_CODING} className="hover:underline" title="Vibe coding for teams">Vibe Coding</a></li>
                        </ul>
                    </div>
                    {SOCIALS.length > 0 && (
                        <div>
                            <h3 className="text-regular-plus mb-4 text-foreground-primary">Follow Us</h3>
                            <div className="flex gap-6 mt-2 items-center">
                                {SOCIALS.map((social) => (
                                    <a key={social.title} href={social.href ?? undefined} target="_blank" rel="noopener noreferrer" title={social.title}>
                                        {social.icon}
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
            {/* Bottom Bar */}
            <div className="max-w-6xl mx-auto px-8 pb-4 pt-24">
                <div className="flex flex-col md:flex-row items-center md:items-center justify-center md:justify-between w-full gap-0 md:gap-4 border-t border-foreground-primary/10 pt-6">
                    {/* Center: Links */}
                    <div className="flex gap-8 text-foreground-tertiary text-small justify-center w-full md:w-auto mb-4 md:mb-0">
                        <a href="/terms-of-service" className="hover:underline" title="Read our Terms of Service">Terms of Service</a>
                        <a href="/privacy-policy" className="hover:underline" title="Read our Privacy Policy">Privacy Policy</a>
                        <a href="/site-map" className="hover:underline" title="View the sitemap">Sitemap</a>
                    </div>
                    {/* Right: Copyright */}
                    <div className="text-foreground-tertiary text-small w-full md:w-auto flex justify-center md:justify-end">© {new Date().getFullYear()} Lathe</div>
                </div>
            </div>
        </footer>
    );
}
