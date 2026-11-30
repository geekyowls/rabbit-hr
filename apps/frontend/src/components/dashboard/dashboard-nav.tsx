'use client';

import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { fetchApi } from '@/utils/api-client';
import { API_ROUTES } from '@/config/api-routes';
import { usePermissions } from '@/hooks/use-permissions';
import { PlanBadge } from '@/components/billing/plan-badge';
import {
  HomeIcon,
  Cog6ToothIcon,
  QuestionMarkCircleIcon,
  SwatchIcon,
  BriefcaseIcon,
  UserGroupIcon,
  ViewColumnsIcon,
  CalendarDaysIcon,
  DocumentCheckIcon,
  ChartBarIcon,
  CpuChipIcon,
  BuildingOffice2Icon,
  ClipboardDocumentCheckIcon,
  EnvelopeIcon,
} from '@heroicons/react/24/solid';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  PERMISSIONS_ENUM,
  PERMISSION_BASE,
} from '@/constants/permissions.constants';
import { useSidebar } from '@/contexts/sidebar-context';
import {
  INBOX_PATH,
  unreadLabel,
  useInboxNav,
} from '@/components/integrations/use-inbox-nav';
import { ProtectedNavLink } from './protected-nav-link';

interface VersionInfo {
  version: string;
  gitCommit: string | null;
  buildTime: string | null;
}

type IconType = React.ComponentType<React.SVGProps<SVGSVGElement>>;

interface NavLeaf {
  href: string;
  label: string;
  icon: IconType;
  activeMatch?: (pathname: string) => boolean;
  requiredPermissions?: string[];
  devOnly?: boolean;
  hidden?: boolean;
  inbox?: boolean;
}

const NAV_ITEMS: NavLeaf[] = [
  {
    href: '/dashboard',
    label: 'Overview',
    icon: HomeIcon,
  },
  {
    href: INBOX_PATH,
    label: 'Inbox',
    icon: EnvelopeIcon,
    activeMatch: (p) => p.startsWith(INBOX_PATH),
    inbox: true,
  },
  {
    href: '/dashboard/jobs',
    label: 'Jobs',
    icon: BriefcaseIcon,
    activeMatch: (p) => p.startsWith('/dashboard/jobs'),
  },
  {
    href: '/dashboard/clients',
    label: 'Clients',
    icon: BuildingOffice2Icon,
    activeMatch: (p) => p.startsWith('/dashboard/clients'),
  },
  {
    href: '/dashboard/candidates',
    label: 'Candidates',
    icon: UserGroupIcon,
    activeMatch: (p) => p.startsWith('/dashboard/candidates'),
  },
  {
    href: '/dashboard/pipeline',
    label: 'Pipeline',
    icon: ViewColumnsIcon,
    activeMatch: (p) => p.startsWith('/dashboard/pipeline'),
  },
  {
    href: '/dashboard/tasks',
    label: 'Tasks',
    icon: ClipboardDocumentCheckIcon,
    activeMatch: (p) => p.startsWith('/dashboard/tasks'),
  },
  {
    href: '/dashboard/interviews',
    label: 'Interviews',
    icon: CalendarDaysIcon,
    activeMatch: (p) => p.startsWith('/dashboard/interviews'),
  },
  {
    href: '/dashboard/offers',
    label: 'Offers',
    icon: DocumentCheckIcon,
    activeMatch: (p) => p.startsWith('/dashboard/offers'),
  },
  {
    href: '/dashboard/reports',
    label: 'Reports',
    icon: ChartBarIcon,
    activeMatch: (p) => p.startsWith('/dashboard/reports'),
  },
  {
    href: '/dashboard/agents',
    label: 'Agents',
    icon: CpuChipIcon,
    activeMatch: (p) => p.startsWith('/dashboard/agents'),
  },
  {
    href: '/dashboard/components',
    label: 'Components',
    icon: SwatchIcon,
    activeMatch: (p) => p.startsWith('/dashboard/components'),
    devOnly: true,
    hidden: true,
  },
  {
    href: '/dashboard/help',
    label: 'Help',
    icon: QuestionMarkCircleIcon,
    activeMatch: (p) => p.startsWith('/dashboard/help'),
    hidden: true,
  },
  {
    href: '/dashboard/settings',
    label: 'Settings',
    icon: Cog6ToothIcon,
    activeMatch: (p) => p.startsWith('/dashboard/settings'),
    requiredPermissions: [
      PERMISSIONS_ENUM.ORGANIZATION_UPDATE,
      PERMISSIONS_ENUM.ORGANIZATION_SETTINGS,
      PERMISSION_BASE.USER_LIST_READ,
    ],
  },
];

function isLeafActive(leaf: NavLeaf, pathname: string): boolean {
  return leaf.activeMatch ? leaf.activeMatch(pathname) : pathname === leaf.href;
}

export function DashboardNav() {
  const pathname = usePathname();
  const { hasAnyPermission } = usePermissions();
  const { collapsed: isCollapsed, mounted } = useSidebar();

  const { data: versionInfo } = useQuery({
    queryKey: ['version'],
    queryFn: () => fetchApi<VersionInfo>(API_ROUTES.VERSION),
    staleTime: Infinity,
  });

  const collapsed = mounted ? isCollapsed : true;
  const inbox = useInboxNav();

  const isLeafVisible = (leaf: NavLeaf) => {
    if (leaf.hidden) return false;
    if (leaf.inbox && !inbox.visible) return false;
    if (leaf.devOnly && process.env.NODE_ENV !== 'development') return false;
    return (
      !leaf.requiredPermissions || hasAnyPermission(leaf.requiredPermissions)
    );
  };

  const renderLeaf = (leaf: NavLeaf) => {
    const isActive = isLeafActive(leaf, pathname);
    const badge = leaf.inbox && inbox.unread > 0 ? inbox.unread : 0;

    if (collapsed) {
      return (
        <TooltipProvider key={leaf.href} delayDuration={0}>
          <Tooltip>
            <TooltipTrigger asChild>
              <ProtectedNavLink
                href={leaf.href}
                className={cn(
                  'flex items-center justify-center h-10 w-10 rounded-md mx-auto relative',
                  isActive
                    ? 'bg-white/25 text-white font-medium ring-1 ring-white/20'
                    : 'text-white/70 hover:bg-white/10 hover:text-white',
                )}
              >
                <leaf.icon className="h-5 w-5" />
                {badge > 0 && (
                  <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-400" />
                )}
              </ProtectedNavLink>
            </TooltipTrigger>
            <TooltipContent side="right">
              {badge > 0 ? `${leaf.label} (${unreadLabel(badge)})` : leaf.label}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }

    return (
      <ProtectedNavLink
        key={leaf.href}
        href={leaf.href}
        className={cn(
          'flex items-center w-full h-10 px-3 py-2 rounded-md relative',
          isActive
            ? 'bg-white/25 text-white font-medium ring-1 ring-white/20'
            : 'text-white/70 hover:bg-white/10 hover:text-white',
        )}
      >
        <leaf.icon className="mr-3 shrink-0 h-4 w-4" />
        <span className="text-sm">{leaf.label}</span>
        {badge > 0 && (
          <span className="ml-auto rounded-full bg-white/20 px-1.5 text-[11px] font-semibold tabular-nums text-white">
            {unreadLabel(badge)}
          </span>
        )}
      </ProtectedNavLink>
    );
  };

  return (
    <nav
      className={cn(
        'hidden lg:flex lg:flex-col shrink-0 bg-gradient-to-b from-[#3F6650] to-[#16201A] h-full transition-all duration-300',
        collapsed ? 'w-16' : 'w-52',
      )}
    >
      <div className="flex flex-col h-full p-3">
        <div className={cn('space-y-2', collapsed && 'space-y-1')}>
          {NAV_ITEMS.map((item) => {
            if (!isLeafVisible(item)) return null;
            return renderLeaf(item);
          })}
        </div>
        <div className="mt-auto">
          {!collapsed && <PlanBadge />}
          {!collapsed && (
            <div className="pt-6 border-t border-white/20 px-3">
              <span className="text-xs text-white/60">
                RabbitHR{versionInfo && ` v${versionInfo.version}`}
              </span>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
