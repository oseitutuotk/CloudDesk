import { useState } from "react";
import { Copy, LogOut, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from "@/api/types";
import { Avatar, AvatarSkeleton } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Modal, Sheet } from "@/components/ui/Dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/Dropdown";
import { Field, Input, PasswordInput, Textarea } from "@/components/ui/Input";
import { Lozenge } from "@/components/ui/Lozenge";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tooltip } from "@/components/ui/Tooltip";
import { categoryConfig, priorityConfig } from "@/features/tickets/fieldConfig";
import { PriorityIndicator } from "@/features/tickets/PriorityIndicator";

/** Development-only page for reviewing primitives at /_ui. Not shipped in production builds. */
export default function UiGallery() {
  const [modalOpen, setModalOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [status, setStatus] = useState<TicketStatus>("Open");
  const [priority, setPriority] = useState<TicketPriority>();
  const [category, setCategory] = useState<TicketCategory>();
  const [loading, setLoading] = useState(false);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-10 px-6 py-10">
      <h1 className="text-title font-semibold">Primitives</h1>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" icon={<Plus size={16} />}>Create</Button>
          <Button>Cancel</Button>
          <Button variant="ghost" icon={<Copy size={14} />} size="sm">Copy link</Button>
          <Button variant="danger">Discard</Button>
          <Button variant="primary" loading={loading} onClick={() => { setLoading(true); setTimeout(() => setLoading(false), 1500); }}>
            Sign in
          </Button>
          <Button variant="primary" disabled>Disabled</Button>
          <Button variant="ghost" size="icon" aria-label="Search"><Search size={16} /></Button>
        </div>
      </Section>

      <Section title="Fields">
        <div className="grid max-w-md gap-4">
          <Field label="Email">{(p) => <Input {...p} type="email" placeholder="you@company.com" />}</Field>
          <Field label="Password" error="Incorrect email or password" labelAside={<a className="text-sm text-accent hover:underline" href="#">Forgot password?</a>}>
            {(p) => <PasswordInput {...p} defaultValue="hunter2hunter2" />}
          </Field>
          <Field label="Priority">
            {(p) => (
              <Select
                {...p}
                value={priority}
                onValueChange={setPriority}
                placeholder="Select priority"
                options={TICKET_PRIORITIES.map((v) => ({ value: v, label: <PriorityIndicator priority={v} /> }))}
              />
            )}
          </Field>
          <Field label="Category" hint={priority ? `Priority: ${priorityConfig[priority].label}` : undefined}>
            {(p) => (
              <Select
                {...p}
                value={category}
                onValueChange={setCategory}
                placeholder="Select category"
                options={TICKET_CATEGORIES.map((v) => ({ value: v, label: categoryConfig[v].label }))}
              />
            )}
          </Field>
          <Field label="Description">{(p) => <Textarea {...p} autoGrow placeholder="What happened, and what did you expect?" />}</Field>
        </div>
      </Section>

      <Section title="Status and priority">
        <div className="flex flex-wrap items-center gap-2">
          {TICKET_STATUSES.map((s) => <Lozenge key={s} status={s} />)}
        </div>
        <div className="flex items-center gap-3">
          <Lozenge status={status} />
          <Button size="sm" onClick={() => setStatus(TICKET_STATUSES[(TICKET_STATUSES.indexOf(status) + 1) % 4]!)}>
            Cycle status
          </Button>
        </div>
        <div className="flex gap-6">{TICKET_PRIORITIES.map((p) => <PriorityIndicator key={p} priority={p} />)}</div>
      </Section>

      <Section title="Avatar, menu, tooltip">
        <div className="flex items-center gap-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="rounded-full" aria-label="Account menu"><Avatar email="ama.mensah@example.com" /></button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-60">
              <DropdownMenuLabel>
                <span className="block truncate text-base text-ink">ama.mensah@example.com</span>
                <span className="text-xs text-muted">Admin</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem icon={<LogOut size={14} />}>Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Avatar email="daberko002@example.com" size="sm" />
          <AvatarSkeleton />
          <Tooltip content="11 Dec 2026, 14:05"><span tabIndex={0} className="text-muted underline decoration-dotted">2h ago</span></Tooltip>
        </div>
      </Section>

      <Section title="Skeleton rows">
        <div className="overflow-hidden rounded-card border border-line bg-surface">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex h-row items-center gap-6 border-b border-line px-4 last:border-0">
              <Skeleton className="h-3.5 w-16" />
              <Skeleton className="h-3.5 flex-1" />
              <Skeleton className="h-6 w-[92px] rounded-full" />
              <Skeleton className="h-3.5 w-20" />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Overlays and toasts">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setModalOpen(true)}>Open modal</Button>
          <Button onClick={() => setSheetOpen(true)}>Open slide-over</Button>
          <Button onClick={() => toast.success("Ticket #A1B2C3 created", { action: { label: "View", onClick: () => {} } })}>Success toast</Button>
          <Button onClick={() => toast.error("Couldn't load tickets", { description: "Check your connection.", action: { label: "Retry", onClick: () => {} } })}>Error toast</Button>
        </div>
      </Section>

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Create ticket"
        footer={<><Button onClick={() => setModalOpen(false)}>Cancel</Button><Button variant="primary">Create</Button></>}
      >
        <Field label="Title">{(p) => <Input {...p} autoFocus />}</Field>
      </Modal>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen} title="Ticket" className="w-full sm:w-[640px]">
        <div className="p-6">
          <p className="font-mono text-sm text-muted">#A1B2C3</p>
          <p className="mt-1 text-title font-semibold">VPN drops every 20 minutes</p>
        </div>
      </Sheet>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-sm font-medium text-muted">{title}</h2>
      {children}
    </section>
  );
}
