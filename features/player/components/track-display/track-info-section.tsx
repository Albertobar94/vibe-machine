"use client";

import { motion } from "framer-motion";
import { Calendar, Clock, HardDrive, KeyRound, Tag, Volume2, Zap } from "lucide-react";

import type { TrackMetadata } from "@/lib/types";
import { formatFileSize, formatTime } from "@/lib/utils";

import { SeekableProgress } from "../seekable-progress";
import { BitrateQualityBadge, MetadataBadge } from "./metadata-badge";

interface TrackInfoSectionProps {
  metadata: TrackMetadata;
  duration: number;
  currentTime: number;
  isPlaying: boolean;
  isLoaded: boolean;
  onSeek: (time: number) => void;
}

export function TrackInfoSection({
  metadata,
  duration,
  currentTime,
  isPlaying,
  isLoaded,
  onSeek,
}: TrackInfoSectionProps) {
  return (
    <div className="flex flex-1 flex-col justify-between p-4 lg:p-6">
      <div className="space-y-2">
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="line-clamp-2 text-2xl font-black leading-tight text-theme lg:text-3xl"
          data-testid="track-title"
        >
          {metadata.title || "Unknown Title"}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="line-clamp-1 text-lg font-semibold text-theme-secondary lg:text-xl"
          data-testid="track-artist"
        >
          {metadata.artist || "Unknown Artist"}
        </motion.p>
        {metadata.album && (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="line-clamp-1 text-base text-theme-muted"
            data-testid="track-album"
          >
            {metadata.album}
          </motion.p>
        )}
      </div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="my-2 flex flex-wrap gap-2"
      >
        <MetadataBadge
          icon={<Clock className="h-3.5 w-3.5" />}
          value={formatTime(duration)}
          large
        />
        {metadata.bpm && (
          <MetadataBadge
            icon={<Zap className="h-3.5 w-3.5" />}
            value={`${metadata.bpm} BPM`}
            accent
            large
          />
        )}
        {metadata.key && (
          <MetadataBadge
            icon={<KeyRound className="h-3.5 w-3.5" />}
            value={metadata.key}
            accent
            large
          />
        )}
        <MetadataBadge
          icon={<HardDrive className="h-3.5 w-3.5" />}
          value={formatFileSize(metadata.fileSize)}
        />
        <MetadataBadge icon={<Volume2 className="h-3.5 w-3.5" />} value={metadata.fileType} />
        {metadata.bitrate && metadata.bitrate > 0 && (
          <BitrateQualityBadge bitrate={Math.round(metadata.bitrate / 1000)} />
        )}
        {metadata.year && (
          <MetadataBadge
            icon={<Calendar className="h-3.5 w-3.5" />}
            value={metadata.year.toString()}
          />
        )}
        {metadata.genre && (
          <MetadataBadge icon={<Tag className="h-3.5 w-3.5" />} value={metadata.genre} accent />
        )}
      </motion.div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
        <SeekableProgress
          currentTime={currentTime}
          duration={duration}
          onSeek={onSeek}
          isPlaying={isPlaying}
          isLoaded={isLoaded}
        />
      </motion.div>
    </div>
  );
}
