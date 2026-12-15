import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { isApiError } from "@/api/apiClient";
import { TICKET_CATEGORIES, TICKET_PRIORITIES, type Ticket } from "@/api/types";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Dialog";
import { FormAlert } from "@/components/ui/FormAlert";
import { Field, Input, Textarea } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { apiErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/cn";
import { categoryConfig } from "./fieldConfig";
import { PriorityIndicator } from "./PriorityIndicator";
import { ticketKey } from "./ticketKey";
import { useCreateTicketMutation } from "./useCreateTicketMutation";

const TITLE_MAX = 120;
const DESCRIPTION_MAX = 5000;

// Mirrors CreateTicketRequest's validation attributes in the backend.
const schema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter a title")
    .max(TITLE_MAX, `Keep the title to ${TITLE_MAX} characters or fewer`),
  description: z
    .string()
    .trim()
    .min(1, "Describe the problem")
    .max(DESCRIPTION_MAX, `Keep the description to ${DESCRIPTION_MAX} characters or fewer`),
  category: z.enum(TICKET_CATEGORIES, { error: "Choose a category" }),
  priority: z.enum(TICKET_PRIORITIES, { error: "Choose a priority" }),
});

type FormInput = z.input<typeof schema>;
type FormValues = z.output<typeof schema>;
type FieldName = keyof FormValues;

const emptyValues = { title: "", description: "", category: undefined, priority: undefined } as unknown as FormInput;

const priorityOptions = TICKET_PRIORITIES.map((p) => ({ value: p, label: <PriorityIndicator priority={p} /> }));
const categoryOptions = TICKET_CATEGORIES.map((c) => ({ value: c, label: categoryConfig[c].label }));

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);

interface CreateTicketModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (ticket: Ticket) => void;
}

export function CreateTicketModal({ open, onClose, onCreated }: CreateTicketModalProps) {
  const navigate = useNavigate();
  const mutation = useCreateTicketMutation();
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement | null>(null);

  const form = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: emptyValues,
  });
  const { errors } = form.formState;
  const values = useWatch({ control: form.control });
  const hasContent = Boolean(values.title?.trim() || values.description?.trim() || values.category || values.priority);

  // Start fresh each time the modal opens.
  useEffect(() => {
    if (open) {
      form.reset(emptyValues);
      setFormError(null);
      mutation.reset();
    }
    // Only on open/close; form and mutation are stable objects.
  }, [open]);

  const requestClose = () => {
    if (mutation.isPending) return;
    if (hasContent) setConfirmingDiscard(true);
    else onClose();
  };

  const onSubmit = (data: FormValues) => {
    setFormError(null);
    mutation.mutate(data, {
      onSuccess: (ticket) => {
        onClose();
        onCreated(ticket);
        toast.success(`Ticket ${ticketKey(ticket.id)} created`, {
          action: { label: "View", onClick: () => navigate(`/tickets/${ticket.id}`) },
        });
      },
      onError: (error) => {
        // 400 with field errors: show them under the matching fields.
        if (isApiError(error) && error.status === 400 && error.errors) {
          let mapped = false;
          for (const [key, messages] of Object.entries(error.errors)) {
            const field = key.replace(/^\$\./, "").replace(/^\w/, (c) => c.toLowerCase()) as FieldName;
            if (field in schema.shape && messages[0]) {
              form.setError(field, { message: messages[0] }, { shouldFocus: !mapped });
              mapped = true;
            }
          }
          if (mapped) return;
        }
        if (isApiError(error) && error.status >= 400 && error.status < 500) {
          setFormError(apiErrorMessage(error));
          return;
        }
        // Network or server error: keep the form open and offer a retry.
        toast.error("Couldn't create the ticket", {
          description: apiErrorMessage(error),
          action: { label: "Retry", onClick: () => void form.handleSubmit(onSubmit)() },
        });
      },
    });
  };

  const onFormKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void form.handleSubmit(onSubmit)();
    }
  };

  const titleLength = values.title?.length ?? 0;
  const descriptionLength = values.description?.length ?? 0;

  return (
    <>
      <Modal
        open={open}
        onOpenChange={(next) => (next ? undefined : requestClose())}
        title="Create ticket"
        onOpenAutoFocus={(e) => {
          // Radix would focus the first button (Close); put the cursor in Title instead.
          e.preventDefault();
          titleRef.current?.focus();
        }}
        onEscapeKeyDown={(e) => {
          e.preventDefault();
          requestClose();
        }}
        onInteractOutside={(e) => {
          e.preventDefault();
          requestClose();
        }}
        footer={
          <>
            <span className="mr-auto hidden text-xs text-muted sm:inline">
              {isMac ? "⌘" : "Ctrl"} + Enter to create
            </span>
            <Button onClick={requestClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" form="create-ticket-form" variant="primary" loading={mutation.isPending}>
              Create
            </Button>
          </>
        }
      >
        <form
          id="create-ticket-form"
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          onKeyDown={onFormKeyDown}
          className="flex flex-col gap-4"
        >
          <FormAlert>{formError}</FormAlert>

          <Field
            label="Title"
            error={errors.title?.message}
            labelAside={<Counter length={titleLength} max={TITLE_MAX} showFrom={TITLE_MAX - 20} />}
          >
            {(p) => {
              const { ref, ...rest } = form.register("title");
              return (
                <Input
                  {...p}
                  {...rest}
                  ref={(el) => {
                    ref(el);
                    titleRef.current = el;
                  }}
                  placeholder="Summarise the problem in a few words"
                  autoComplete="off"
                />
              );
            }}
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" error={errors.category?.message}>
              {(p) => (
                <Controller
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <Select
                      {...p}
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      options={categoryOptions}
                      placeholder="Select category"
                    />
                  )}
                />
              )}
            </Field>
            <Field label="Priority" error={errors.priority?.message}>
              {(p) => (
                <Controller
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <Select
                      {...p}
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      options={priorityOptions}
                      placeholder="Select priority"
                    />
                  )}
                />
              )}
            </Field>
          </div>

          <Field
            label="Description"
            error={errors.description?.message}
            labelAside={
              <Counter length={descriptionLength} max={DESCRIPTION_MAX} showFrom={DESCRIPTION_MAX - 500} />
            }
          >
            {(p) => (
              <Textarea
                {...p}
                {...form.register("description")}
                autoGrow
                maxHeight={320}
                rows={5}
                placeholder="What happened, what you expected, and any steps to reproduce it"
              />
            )}
          </Field>
        </form>
      </Modal>

      <Modal
        open={confirmingDiscard}
        onOpenChange={setConfirmingDiscard}
        title="Discard this ticket?"
        description="What you've written will be lost."
        className="max-w-[400px]"
        footer={
          <>
            <Button onClick={() => setConfirmingDiscard(false)} autoFocus>
              Keep editing
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmingDiscard(false);
                onClose();
              }}
            >
              Discard
            </Button>
          </>
        }
      />
    </>
  );
}

/** "112 / 120", shown only near the limit and red once past it. */
function Counter({ length, max, showFrom }: { length: number; max: number; showFrom: number }) {
  if (length < showFrom) return null;
  return (
    <span aria-live="polite" className={cn("text-xs tabular", length > max ? "font-medium text-danger" : "text-muted")}>
      {length.toLocaleString("en-GB")} / {max.toLocaleString("en-GB")}
    </span>
  );
}
