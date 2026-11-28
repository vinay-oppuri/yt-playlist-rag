"use client";

import { Input, Label } from "@repo/ui";

interface IngestAdvancedFieldsProps {
  targetWords: number;
  overlapWords: number;
  collectionName: string;
  onChangeTargetWords: (value: number) => void;
  onChangeOverlapWords: (value: number) => void;
  onChangeCollectionName: (value: string) => void;
}

export function IngestAdvancedFields({
  targetWords,
  overlapWords,
  collectionName,
  onChangeTargetWords,
  onChangeOverlapWords,
  onChangeCollectionName,
}: IngestAdvancedFieldsProps) {
  return (
    <div className="mt-2.5 grid grid-cols-3 gap-2.5 rounded-[10px] border border-border bg-subtle p-3">
      <div className="flex flex-col gap-1">
        <Label htmlFor="ingest-target-words" className="text-[0.72rem]">
          Target Words
        </Label>
        <Input
          id="ingest-target-words"
          type="number"
          min={50}
          max={1000}
          value={targetWords}
          onChange={(e) => onChangeTargetWords(Number(e.target.value) || 180)}
        />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor="ingest-overlap-words" className="text-[0.72rem]">
          Overlap Words
        </Label>
        <Input
          id="ingest-overlap-words"
          type="number"
          min={0}
          max={200}
          value={overlapWords}
          onChange={(e) => onChangeOverlapWords(Number(e.target.value) || 35)}
        />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor="ingest-collection" className="text-[0.72rem]">
          Collection
        </Label>
        <Input
          id="ingest-collection"
          type="text"
          value={collectionName}
          onChange={(e) => onChangeCollectionName(e.target.value)}
        />
      </div>
    </div>
  );
}
