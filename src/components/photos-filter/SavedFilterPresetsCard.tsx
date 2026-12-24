import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { SavedPhotoFilterPreset } from "@/utils/photosFilter/savedPresets";

type SavedFilterPresetsCardProps = {
  presets: SavedPhotoFilterPreset[];
  selectedId: string;
  onApply: (id: string) => void;
  onDelete: (preset: SavedPhotoFilterPreset) => void;
};

const SavedFilterPresetsCard = ({
  presets,
  selectedId,
  onApply,
  onDelete,
}: SavedFilterPresetsCardProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Saved presets</CardTitle>
        <CardDescription>
          Your tweaked looks stay on this device and can be reused anytime.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {presets.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Tweak a preset, then save it to keep those adjustments.
          </p>
        ) : (
          presets.map((preset) => {
            const isSelected = selectedId === preset.id;
            return (
              <div key={preset.id} className="flex items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => onApply(preset.id)}
                  className={`min-w-0 flex-1 text-left rounded-md border px-3 py-2 transition-colors ${
                    isSelected
                      ? "border-unicorn-purple bg-unicorn-purple/10"
                      : "border-input hover:bg-accent"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-medium truncate">{preset.name}</div>
                    <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                      Saved
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground truncate">{preset.description}</div>
                </button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="shrink-0"
                  aria-label={`Delete ${preset.name}`}
                  onClick={() => onDelete(preset)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
};

export default SavedFilterPresetsCard;
