import { Link, useRouter } from "@tanstack/react-router";
import {
  ChevronDown,
  LogOut,
  Menu,
  Search,
  ShoppingCart,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import Logo from "./Logo";
import SearchBox from "./SearchBox";
import Container from "@/components/ui/Container";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useQuoteCart } from "@/hooks/use-quote-cart";

const primaryNavItems = [
  {
    to: "/catalogo",
    label: "Catálogo",
    activePrefixes: ["/catalogo", "/departamento/", "/detalhes/"],
  },
  { to: "/categorias", label: "Categorias", activePrefixes: ["/categorias"] },
  { to: "/sobre", label: "Empresa", activePrefixes: ["/sobre", "/quemsomos"] },
  { to: "/contato", label: "Contato", activePrefixes: ["/contato", "/localizacao"] },
] as const;

const primaryNavLinkClass =
  "focus-ring relative inline-flex min-h-11 items-center rounded-sm px-2 text-body-sm font-medium tracking-tight text-foreground-muted transition-colors duration-200 after:absolute after:inset-x-2 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-200 hover:text-foreground hover:after:scale-x-100 focus-visible:after:scale-x-100 motion-reduce:transition-none motion-reduce:after:transition-none";

function isPrimaryNavItemActive(pathname: string, activePrefixes: readonly string[]) {
  return activePrefixes.some((prefix) =>
    prefix.endsWith("/") ? pathname.startsWith(prefix) : pathname === prefix,
  );
}

function firstNameFrom(email?: string, fullName?: string) {
  const candidate = fullName?.trim().split(/\s+/)[0] || email?.split("@")[0];
  if (!candidate) return "Conta";
  return candidate.charAt(0).toUpperCase() + candidate.slice(1).toLowerCase();
}

export default function Header() {
  const pathname = useRouter().state.location.pathname;
  const { user, isAdmin, loading } = useAuth();
  const { count } = useQuoteCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopSearchOpen, setDesktopSearchOpen] = useState(false);

  const fullName =
    typeof user?.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : typeof user?.user_metadata?.name === "string"
        ? user.user_metadata.name
        : undefined;
  const firstName = firstNameFrom(user?.email, fullName);

  if (pathname === "/") {
    return <LandingHeader />;
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Não foi possível encerrar a sessão. Tente novamente.");
      return;
    }
    toast.success("Sessão encerrada");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-hairline bg-surface">
      <Container className="flex h-16 items-center gap-2 lg:h-20 lg:gap-4">
        <Logo className="shrink-0" imageClassName="h-16 lg:h-20" />

        <nav
          inert={desktopSearchOpen}
          aria-hidden={desktopSearchOpen}
          className={`ml-4 hidden flex-1 items-center gap-2 transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none lg:flex ${
            desktopSearchOpen ? "pointer-events-none -translate-x-2 opacity-0" : "opacity-100"
          }`}
          aria-label="Navegação principal"
        >
          {primaryNavItems.map((item) => {
            const active = isPrimaryNavItemActive(pathname, item.activePrefixes);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={`${primaryNavLinkClass} ${
                  active ? "font-semibold text-foreground after:scale-x-100" : ""
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1 lg:border-l lg:border-hairline lg:pl-4">
          <HeaderCatalogSearch mobile className="flex lg:hidden" />
          <HeaderCatalogSearch className="hidden lg:flex" onExpandedChange={setDesktopSearchOpen} />

          <Link
            to="/carrinho"
            aria-label={count > 0 ? `Lista de cotação com ${count} unidades` : "Lista de cotação"}
            className="focus-ring relative inline-flex min-h-11 items-center gap-2 rounded-sm bg-primary px-4 text-label font-semibold text-white transition-colors duration-200 hover:bg-primary-hover motion-reduce:transition-none"
          >
            <ShoppingCart className="size-5" aria-hidden />
            <span className="hidden sm:inline">Cotação</span>
            {count > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand-accent px-1 text-caption font-bold text-white ring-2 ring-surface">
                {count > 99 ? "99+" : count}
              </span>
            )}
          </Link>

          {!loading && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Abrir menu da conta"
                  className="focus-ring hidden min-h-11 items-center gap-2 rounded-sm px-2 text-label font-semibold text-foreground transition-colors duration-200 hover:text-primary lg:inline-flex motion-reduce:transition-none"
                >
                  <span
                    className="grid size-8 place-items-center rounded-sm bg-primary-muted text-caption font-bold text-primary"
                    aria-hidden
                  >
                    {firstName.charAt(0)}
                  </span>
                  {firstName}
                  <ChevronDown className="size-4 text-ink-soft" aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <AccountMenu
                email={user.email}
                fullName={fullName}
                isAdmin={isAdmin}
                onSignOut={signOut}
              />
            </DropdownMenu>
          ) : !loading ? (
            <Link
              to="/auth"
              search={{ mode: "login" }}
              className="focus-ring hidden min-h-11 items-center rounded-sm px-2 text-label font-semibold text-foreground transition-colors duration-200 hover:text-primary lg:inline-flex motion-reduce:transition-none"
            >
              Entrar
            </Link>
          ) : (
            <span className="skeleton hidden h-11 w-24 rounded-sm lg:block" aria-hidden />
          )}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Abrir menu"
                className="focus-ring inline-grid size-11 place-items-center rounded-sm text-foreground transition-colors duration-200 hover:text-primary lg:hidden motion-reduce:transition-none"
              >
                <Menu className="size-6" aria-hidden />
              </button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="flex w-full max-w-md flex-col gap-0 border-hairline bg-surface p-0"
            >
              <SheetHeader className="border-b border-hairline px-6 py-6 text-left">
                <SheetTitle className="text-title-sm tracking-tight">Menu</SheetTitle>
                <SheetDescription>Navegue pelo catálogo e pelos canais ItaSafety.</SheetDescription>
              </SheetHeader>

              <div className="border-b border-hairline px-4 py-4">
                <SearchBox
                  id="mobile-header-search"
                  onNavigate={() => setMobileOpen(false)}
                  placeholder="Buscar no catálogo"
                />
              </div>

              <nav className="flex-1 overflow-y-auto px-4 py-6" aria-label="Navegação móvel">
                <div className="grid gap-2">
                  {primaryNavItems.map((item) => {
                    const active = isPrimaryNavItemActive(pathname, item.activePrefixes);
                    return (
                      <MobileLink
                        key={item.to}
                        to={item.to}
                        active={active}
                        onNavigate={() => setMobileOpen(false)}
                      >
                        {item.label}
                      </MobileLink>
                    );
                  })}
                </div>

                <div className="mt-8 border-t border-hairline pt-4">
                  <p className="px-4 text-caption font-semibold uppercase tracking-wide text-foreground-muted">
                    Sua área
                  </p>
                  <div className="mt-2 grid gap-2">
                    <MobileLink to="/carrinho" onNavigate={() => setMobileOpen(false)}>
                      Lista de cotação{count > 0 ? ` (${count})` : ""}
                    </MobileLink>
                    {user && (
                      <MobileLink to="/minhas-cotacoes" onNavigate={() => setMobileOpen(false)}>
                        Minhas cotações
                      </MobileLink>
                    )}
                  </div>
                </div>
              </nav>

              <div className="border-t border-hairline p-4">
                {user ? (
                  <div className="space-y-2">
                    <p className="px-2 text-body-sm font-semibold text-foreground">
                      {fullName || firstName}
                    </p>
                    {isAdmin && (
                      <SheetClose asChild>
                        <Link
                          to="/admin"
                          className="focus-ring flex min-h-11 items-center rounded-sm px-4 text-body-sm font-semibold text-foreground transition-colors duration-200 hover:text-primary motion-reduce:transition-none"
                        >
                          Painel administrativo
                        </Link>
                      </SheetClose>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        void signOut();
                      }}
                      className="focus-ring flex min-h-11 w-full items-center gap-2 rounded-sm px-4 text-body-sm font-semibold text-danger transition-colors duration-200 hover:bg-danger-muted motion-reduce:transition-none"
                    >
                      <LogOut className="size-4" aria-hidden />
                      Sair
                    </button>
                  </div>
                ) : (
                  <SheetClose asChild>
                    <Link
                      to="/auth"
                      search={{ mode: "login" }}
                      className="focus-ring inline-flex min-h-12 w-full items-center justify-center rounded-sm bg-primary px-4 text-body-sm font-semibold text-white transition-colors duration-200 hover:bg-primary-hover motion-reduce:transition-none"
                    >
                      Entrar ou criar conta
                    </Link>
                  </SheetClose>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </Container>
    </header>
  );
}

function HeaderCatalogSearch({
  className,
  mobile = false,
  onExpandedChange,
  onNavigate,
}: {
  className?: string;
  mobile?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  onNavigate?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [closing, setClosing] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const closeSearch = () => {
    if (mobile) {
      setExpanded(false);
      onExpandedChange?.(false);
      return;
    }
    setClosing(true);
    onExpandedChange?.(false);
  };

  useEffect(() => {
    if (!expanded) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (wrapperRef.current?.contains(event.target as Node)) return;
      if (mobile) setExpanded(false);
      else {
        setClosing(true);
        onExpandedChange?.(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [expanded, mobile, onExpandedChange]);

  return (
    <div
      ref={wrapperRef}
      className={`${className ?? "flex"} relative h-11 w-11 shrink-0 justify-end`}
    >
      {expanded ? (
        <div
          className={
            mobile
              ? "fixed inset-x-4 top-20 z-50"
              : "absolute right-0 top-0 z-[60] w-[min(42rem,calc(100vw-31rem))] 2xl:w-[46rem]"
          }
        >
          <div
            onAnimationEnd={(event) => {
              if (!closing || event.currentTarget !== event.target) return;
              setExpanded(false);
              setClosing(false);
            }}
            className={
              mobile
                ? undefined
                : `${closing ? "header-search-collapse-right" : "header-search-expand-left"} ml-auto`
            }
          >
            <SearchBox
              autoFocus
              id={mobile ? "mobile-quick-search" : "desktop-header-search"}
              onDismiss={closeSearch}
              onNavigate={() => {
                setExpanded(false);
                setClosing(false);
                onExpandedChange?.(false);
                onNavigate?.();
              }}
              placeholder="Buscar produto, categoria ou CA"
              className={
                mobile
                  ? "animate-search-reveal"
                  : closing
                    ? "header-search-content-exit"
                    : "header-search-content-enter"
              }
            />
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setClosing(false);
            setExpanded(true);
            onExpandedChange?.(true);
          }}
          aria-label="Abrir busca no catálogo"
          aria-expanded="false"
          className="focus-ring grid size-11 place-items-center rounded-sm text-foreground-muted transition-colors duration-200 hover:text-primary motion-reduce:transition-none"
        >
          <Search className="size-5" aria-hidden />
        </button>
      )}
    </div>
  );
}

const landingNavLinkClass =
  "landing-anchor focus-ring inline-flex min-h-11 items-center rounded-sm px-2 text-[11px] font-semibold text-foreground-muted hover:text-foreground sm:px-3 sm:text-body-sm";

function LandingHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-50 bg-transparent">
      <div className="mx-auto flex h-20 w-full max-w-[1600px] items-center px-4 sm:px-8">
        <Logo imageClassName="h-12 origin-center scale-[1.18] sm:h-14 sm:scale-[1.15]" />
        <nav
          className="ml-3 flex items-center gap-0 sm:ml-7 sm:gap-1 lg:ml-12"
          aria-label="Navegação da página"
        >
          <a href="#inicio" className={landingNavLinkClass}>
            Início
          </a>
          <a href="#motivos" className={landingNavLinkClass}>
            Motivos
          </a>
          <a href="#perguntas" className={landingNavLinkClass}>
            Perguntas
          </a>
        </nav>
      </div>
    </header>
  );
}

function AccountMenu({
  email,
  fullName,
  isAdmin,
  onSignOut,
}: {
  email?: string;
  fullName?: string;
  isAdmin: boolean;
  onSignOut: () => Promise<void>;
}) {
  return (
    <DropdownMenuContent align="end" sideOffset={8} className="w-72 rounded-lg border-hairline p-2">
      <DropdownMenuLabel className="flex items-center gap-2 px-2 py-2">
        <span
          className="grid size-8 shrink-0 place-items-center rounded-sm bg-primary-muted text-caption font-bold text-primary"
          aria-hidden
        >
          {(fullName || email || "I").charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-body-sm font-semibold text-foreground">
            {fullName || "Sua conta"}
          </span>
          {email && (
            <span className="mt-1 block truncate text-caption font-normal text-foreground-muted">
              {email}
            </span>
          )}
        </span>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <AccountLink to="/minhas-cotacoes" label="Minhas cotações" />
      <AccountLink to="/perfil" label="Perfil da empresa" />
      <AccountLink to="/configuracoes" label="Configurações" />
      {isAdmin && <AccountLink to="/admin" label="Painel administrativo" />}
      <DropdownMenuSeparator />
      <DropdownMenuItem
        onSelect={() => void onSignOut()}
        className="min-h-11 cursor-pointer rounded-sm px-2 font-semibold text-danger focus:bg-danger-muted focus:text-danger"
      >
        <LogOut className="size-4" aria-hidden />
        Sair
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
}

function AccountLink({
  to,
  label,
}: {
  to: "/minhas-cotacoes" | "/perfil" | "/configuracoes" | "/admin";
  label: string;
}) {
  return (
    <DropdownMenuItem asChild className="cursor-pointer p-0">
      <Link
        to={to}
        className="flex min-h-11 w-full items-center rounded-sm px-2 text-body-sm font-semibold text-foreground"
      >
        {label}
      </Link>
    </DropdownMenuItem>
  );
}

function MobileLink({
  to,
  active = false,
  onNavigate,
  children,
}: {
  to: "/catalogo" | "/categorias" | "/sobre" | "/contato" | "/carrinho" | "/minhas-cotacoes";
  active?: boolean;
  onNavigate: () => void;
  children: React.ReactNode;
}) {
  return (
    <SheetClose asChild>
      <Link
        to={to}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={`focus-ring flex min-h-12 items-center rounded-sm px-4 text-body text-foreground transition-colors duration-200 hover:text-primary motion-reduce:transition-none ${
          active ? "font-semibold text-primary" : "font-medium"
        }`}
      >
        {children}
      </Link>
    </SheetClose>
  );
}
