import { useCallback, useEffect, useRef } from "react";
import { PresetManagerEditor } from "./preset-manager-editor";
import type { PresetManagerCrud } from "./preset-manager-crud";
import type { PresetManagerPreset } from "./preset-manager-types";

/**
 * The manager's editor, wired to the CRUD hook — and the one place that decides
 * what each of the editor's three exits MEANS.
 *
 * Extracted for the size budget, not for reuse: the dialog owns the sections and
 * this owns the form, which is also the split the reader sees. A save from here
 * collapses the editor (the change is done; a second copy of the form is not the
 * receipt), Close collapses only the editor (the list, the routing sections and
 * the reader's place in them are not part of "I am done with this form"), and
 * dismissing the dialog remains the dialog's own close.
 */
export function PresetManagerEditorSlot({
  crud,
  presets,
}: {
  crud: PresetManagerCrud;
  presets: PresetManagerPreset[];
}) {
  const formRef = useRef<HTMLDivElement | null>(null);
  const closeEditor = useCallback(() => crud.closeForm(), [crud]);
  const saveAndCollapse = useCallback(
    () => void crud.save({ collapseOnSuccess: true }),
    [crud],
  );

  useEffect(() => {
    if (crud.formOpen) formRef.current?.scrollIntoView({ block: "nearest" });
  }, [crud.formOpen]);

  return (
    <PresetManagerEditor
      presets={presets}
      busy={crud.busy}
      form={crud.form}
      formOpen={crud.formOpen}
      message={crud.message}
      formRef={formRef}
      onNew={crud.startNew}
      onEdit={crud.startEdit}
      onSetDefault={(preset) => void crud.setDefault(preset)}
      onDelete={(preset) => crud.requestDelete(preset)}
      onToggleForm={() => crud.setFormOpen((current) => !current)}
      onChange={crud.setForm}
      onSave={saveAndCollapse}
      onClose={closeEditor}
    />
  );
}
