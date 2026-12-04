import { useEffect, useRef, useState, type ReactNode } from "react";
import { presetProviderGroups } from "../../lib/preset-selection.mjs";
import { PresetExecutionPicker } from "./preset-execution-picker";

export type PresetSummary = {
  id: string;
  name: string;
  providerId: string;
  modelId: string;
  reasoningLevel: string;
  permissionMode: string;
  environmentKind: string;
  isDefault: boolean;
};

export type ProviderCatalog = {
  providers: Array<{
    id: string;
    displayName: string;
    modelsAvailable: boolean;
  }>;
  models: Array<{
    providerId: string;
    model: string;
    displayName: string;
  }>;
};

export type PresetExecutionValue = {
  providerId: string;
  modelId: string;
  reasoningLevel: string;
  permissionMode: "accept-edits" | "auto" | "full";
};

type PresetAssignOptionsProps = {
  open: boolean;
  presets: PresetSummary[];
  catalog: ProviderCatalog;
  selected: string | null;
  customValue: PresetExecutionValue;
  onCustomChange: (value: PresetExecutionValue) => void;
  onSelect: (value: string) => void;
};

function PresetOptionText({
  title,
  subtitle,
}: {
  title: React.ReactNode;
  subtitle?: string;
}) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block truncate font-medium">{title}</span>
      {subtitle ? (
        <span className="block truncate font-mono text-[11px] text-muted-foreground">
          {subtitle}
        </span>
      ) : null}
    </span>
  );
}

function PresetOptionRow({
  selected,
  value,
  title,
  subtitle,
  onSelect,
}: {
  selected: string | null;
  value: string;
  title: React.ReactNode;
  subtitle?: string;
  onSelect: (value: string) => void;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-2 rounded-md border p-2 text-sm ${
        selected === value ? "border-primary bg-primary/10" : "border-border"
      }`}
    >
      <input
        type="radio"
        name="card-preset"
        checked={selected === value}
        onChange={() => onSelect(value)}
        className="accent-primary"
      />
      <PresetOptionText title={title} subtitle={subtitle} />
    </label>
  );
}

function CustomPresetOption({
  selected,
  value,
  onChange,
  onSelect,
}: {
  selected: boolean;
  value: PresetExecutionValue;
  onChange: (value: PresetExecutionValue) => void;
  onSelect: () => void;
}) {
  return (
    <div>
      <p className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Custom provider + model
      </p>
      <label
        className={`flex cursor-pointer items-start gap-2 rounded-md border p-2 text-sm ${
          selected ? "border-primary bg-primary/10" : "border-border"
        }`}
      >
        <input
          type="radio"
          name="card-preset"
          checked={selected}
          onChange={onSelect}
          className="accent-primary mt-1"
        />
        <span className="min-w-0 flex-1" onClick={(event) => event.stopPropagation()}>
          {/* The picker is Custom's contents, so it appears once Custom is the
              choice. Unselected, it rendered "Pick or create a preset to
              configure its provider and model" above the reader's own saved
              presets — a form with nothing to fill in, standing where the
              presets they were looking for should have been. */}
          {selected
            ? <PresetExecutionPicker value={value} onChange={onChange} />
            : <span className="text-muted-foreground">Choose a provider and model for this card</span>}
        </span>
      </label>
    </div>
  );
}

type ProviderModelGroup = {
  provider: ProviderCatalog["providers"][number];
  models: ProviderCatalog["models"];
};

function ProviderPresetOptions({
  groups,
  selected,
  onSelect,
}: {
  groups: ProviderModelGroup[];
  selected: string | null;
  onSelect: (value: string) => void;
}) {
  return groups.map(({ provider, models }) => (
    <div key={provider.id} className="pt-1">
      <p className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {provider.displayName} · {models.length}
      </p>
      <div className="space-y-1">
        {models.map((model) => (
          <PresetOptionRow
            key={`${provider.id}/${model.model}`}
            selected={selected}
            value={`model:${provider.id}/${model.model}`}
            title={model.displayName}
            subtitle={`${provider.id}/${model.model}`}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  ));
}

function useScrollFade(
  open: boolean,
  presets: PresetSummary[],
  catalog: ProviderCatalog,
) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const [canScrollDown, setCanScrollDown] = useState(false);
  const updateFade = () => {
    const element = listRef.current;
    if (element) {
      const remaining = element.scrollHeight - element.scrollTop - element.clientHeight;
      setCanScrollDown(remaining > 8);
    }
  };
  useEffect(() => {
    updateFade();
  }, [open, presets, catalog]);
  return { listRef, canScrollDown, updateFade };
}

function PresetOptionList({
  open,
  presets,
  catalog,
  children,
}: {
  open: boolean;
  presets: PresetSummary[];
  catalog: ProviderCatalog;
  children: ReactNode;
}) {
  const { listRef, canScrollDown, updateFade } = useScrollFade(open, presets, catalog);
  return (
    <div className="relative">
      <div
        ref={listRef}
        onScroll={updateFade}
        className="max-h-64 space-y-1 overflow-auto"
      >
        {children}
      </div>
      {canScrollDown ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-background to-transparent"
        />
      ) : null}
    </div>
  );
}

/**
 * The reader's own presets, in the order they should read: the board default
 * first because it is what applies to every card, then the saved ones.
 */
function SavedPresetOptions({ presets, defaultPreset, selected, onSelect }: {
  presets: PresetSummary[];
  defaultPreset: PresetSummary | null;
  selected: string | null;
  onSelect: (value: string) => void;
}) {
  return (
    <>
      <PresetOptionRow
        selected={selected}
        value="default"
        title={<>Board default{defaultPreset ? ` · ${defaultPreset.name}` : ""}</>}
        subtitle={defaultPreset ? `${defaultPreset.providerId}/${defaultPreset.modelId}` : undefined}
        onSelect={onSelect}
      />
      {presets.map((preset) => (
        <PresetOptionRow
          key={preset.id}
          selected={selected}
          value={`preset:${preset.id}`}
          title={preset.name}
          subtitle={`${preset.providerId}/${preset.modelId}`}
          onSelect={onSelect}
        />
      ))}
    </>
  );
}

export function PresetAssignOptions({
  open,
  presets,
  catalog,
  selected,
  customValue,
  onCustomChange,
  onSelect,
}: PresetAssignOptionsProps) {
  const defaultPreset = presets.find((preset) => preset.isDefault) ?? null;
  const customPresets = presets.filter((preset) => !preset.isDefault);
  const providerGroups = presetProviderGroups(catalog);
  // The provider catalog is Custom's contents, not a third section beside the
  // presets: rendering it always buried the reader's own presets under a
  // hundred model rows on a dialog that scrolls at 16rem, which is how "I did
  // not see the presets I registered" was reported. Presets lead; the catalog
  // appears when Custom is the choice that needs it.
  //
  // Open and checked are different roles — see `showsProviderCatalog`. Passing
  // the catalog's boolean to the Custom row too marked two radios checked and
  // mounted Custom's picker holding the board default's values, so touching it
  // replaced the model the reader had just picked.
  const catalogOpen = showsProviderCatalog(selected);
  const customChoice = selected === "custom";
  const optionCount = customPresets.length + 2 + (catalogOpen ? catalog.models.length : 0);
  return (
    <>
      <p className="text-[11px] text-muted-foreground">
        {optionCount} options · {providerGroups.length} providers — scroll for more below.
      </p>
      <PresetOptionList open={open} presets={presets} catalog={catalog}>
        <AssignOptionRows
          presets={presets}
          customPresets={customPresets}
          defaultPreset={defaultPreset}
          providerGroups={providerGroups}
          catalog={catalog}
          custom={customChoice}
          catalogOpen={catalogOpen}
          selected={selected}
          customValue={customValue}
          onCustomChange={onCustomChange}
          onSelect={onSelect}
        />
      </PresetOptionList>
    </>
  );
}

/**
 * Whether the provider catalog is on screen.
 *
 * Custom's contents belong to Custom, but "Custom" is not one value: a model row
 * selects `model:<provider>/<model>`, so gating on the literal word unmounted
 * the catalog on the click that chose a model from it — the picked row vanished,
 * Custom fell back to its "choose a provider and model" sentence, and Apply
 * stayed enabled over a selection no longer visible. A model selection IS the
 * catalog being open: it is Custom with a value chosen.
 */
function showsProviderCatalog(selected: string | null): boolean {
  return selected === "custom" || (selected?.startsWith("model:") ?? false);
}

function AssignOptionRows({
  presets,
  customPresets,
  defaultPreset,
  providerGroups,
  catalog,
  custom,
  catalogOpen,
  selected,
  customValue,
  onCustomChange,
  onSelect,
}: {
  presets: PresetSummary[];
  customPresets: PresetSummary[];
  defaultPreset: PresetSummary | null;
  providerGroups: ProviderModelGroup[];
  catalog: ProviderCatalog;
  custom: boolean;
  catalogOpen: boolean;
  selected: string | null;
  customValue: PresetExecutionValue;
  onCustomChange: (value: PresetExecutionValue) => void;
  onSelect: (value: string) => void;
}) {
  return (
    <>
      <SavedPresetOptions
        presets={customPresets}
        defaultPreset={defaultPreset}
        selected={selected}
        onSelect={onSelect}
      />
      <CustomPresetOption
        selected={custom}
        value={customValue}
        onChange={onCustomChange}
        onSelect={() => onSelect("custom")}
      />
      {catalogOpen ? (
        <ProviderPresetOptions groups={providerGroups} selected={selected} onSelect={onSelect} />
      ) : null}
      {presets.length === 0 && catalog.providers.length === 0 ? (
        <p className="text-xs text-muted-foreground">No presets or providers available.</p>
      ) : null}
    </>
  );
}
