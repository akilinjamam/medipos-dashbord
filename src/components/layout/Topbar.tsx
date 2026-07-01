import { useNavigate } from 'react-router-dom';
import { PanelLeft, Menu, LogOut, User as UserIcon, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/features/auth/hooks';
import { useLogout } from '@/features/auth/useLogout';
import { useTheme } from '@/components/theme/useTheme';
import { BranchSwitcher } from './BranchSwitcher';

const planVariant: Record<string, 'secondary' | 'default' | 'success'> = {
  silver: 'secondary',
  gold: 'default',
  platinum: 'success',
};

export function Topbar({
  onToggleSidebar,
  onOpenMobileMenu,
}: {
  onToggleSidebar: () => void;
  onOpenMobileMenu: () => void;
}) {
  const { user, tenant } = useAuth();
  const logout = useLogout();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center gap-3">
        {/* Mobile: open the off-canvas drawer. */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        {/* Desktop: collapse/expand the persistent rail. */}
        <Button
          variant="ghost"
          size="icon"
          className="hidden md:inline-flex"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
        >
          <PanelLeft className="h-5 w-5" />
        </Button>
        <div className="leading-tight">
          <p className="text-sm font-semibold">{tenant?.name ?? 'My Pharmacy'}</p>
          <p className="text-xs text-muted-foreground">Admin Dashboard</p>
        </div>
        {tenant?.plan && (
          <Badge variant={planVariant[tenant.plan] ?? 'secondary'} className="capitalize">
            {tenant.plan}
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-2">
        <BranchSwitcher />
        <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Avatar name={user?.name} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span>{user?.name}</span>
                <span className="text-xs font-normal capitalize text-muted-foreground">
                  {user?.role}
                </span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate('/profile')}>
              <UserIcon className="h-4 w-4" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => logout()} className="text-destructive">
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
