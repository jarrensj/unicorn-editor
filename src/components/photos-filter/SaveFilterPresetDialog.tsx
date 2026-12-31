import { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_SAVED_PHOTO_FILTER_PRESET_NAME_LENGTH } from "@/utils/photosFilter/savedPresets";

type SaveFilterPresetDialogProps = {
  open: boolean;
  name: string;
  error: string | null;
  onNameChange: (name: string) => void;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
};

const SaveFilterPresetDialog = ({
  open,
  name,
  error,
  onNameChange,
  onOpenChange,
  onSubmit,
}: SaveFilterPresetDialogProps) => {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Save preset</DialogTitle>
            <DialogDescription>
              Name this look so you can reuse the current slider adjustments later.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="saved-filter-preset-name">Preset name</Label>
            <Input
              id="saved-filter-preset-name"
              value={name}
              maxLength={MAX_SAVED_PHOTO_FILTER_PRESET_NAME_LENGTH}
              autoFocus
              onChange={(event) => onNameChange(event.target.value)}
              placeholder="Moody custom"
            />
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="unicorn-button sparkle-cursor">
              Save preset
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SaveFilterPresetDialog;
