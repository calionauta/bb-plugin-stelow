import { Button } from "@/components/ui/button";
import {
  PresetManagerFormBody,
  PresetManagerFormToggle,
} from "./preset-manager-form-body";
import type { PresetManagerForm } from "./preset-manager-types";

type PresetManagerFormProps = {
  form: PresetManagerForm;
  builtIn: boolean;
  formOpen: boolean;
  busy: boolean;
  message: string | null;
  formRef: React.RefObject<HTMLDivElement | null>;
  onToggle: () => void;
  onNew: () => void;
  onChange: (next: PresetManagerForm) => void;
  onSave: () => void;
  onClose: () => void;
};

/**
 * The editor, or nothing at all.
 *
 * It used to be a bordered box that was always there: before anyone pressed
 * New preset, before anyone pressed Edit, its header read "New preset" with a
 * Show toggle next to it. That is a form the reader did not open, described as
 * if they had — "why is this here when I did not click New preset?" — and it
 * pushed the presets list up to make room for it. A closed editor is now
 * *absent* rather than collapsed, which is also what makes Close mean what it
 * says: after it, there is nothing left claiming to be an editor.
 */
export function PresetManagerFormView({
  form,
  builtIn,
  formOpen,
  busy,
  message,
  formRef,
  onToggle,
  onNew,
  onChange,
  onSave,
  onClose,
}: PresetManagerFormProps) {
  const editing = form.id !== null;
  // A brand-new editor with nothing typed in it yet is still worth showing: it
  // is the answer to New preset. A new editor that was collapsed, or an edit
  // that was, is not.
  if (!formOpen && !editing) return null;
  return (
    <div ref={formRef} className="mt-3 rounded-md border bg-muted/30 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">
          {editing ? `Edit ${form.name}` : "New preset"}
        </h4>
        <div className="flex shrink-0 gap-1">
          {editing ? (
            <Button size="sm" variant="ghost" onClick={onNew}>
              New preset
            </Button>
          ) : null}
          <PresetManagerFormToggle open={formOpen} onToggle={onToggle} />
        </div>
      </div>
      {formOpen ? (
        <PresetManagerFormBody
          form={form}
          builtIn={builtIn}
          busy={busy}
          message={message}
          onChange={onChange}
          onSave={onSave}
          onClose={onClose}
        />
      ) : null}
    </div>
  );
}
