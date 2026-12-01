CREATE TABLE `kick_song_request` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`message_id` text NOT NULL,
	`video` text NOT NULL,
	`viewer` integer NOT NULL,
	`name` text NOT NULL,
	`created` integer NOT NULL,
	`updated` integer NOT NULL,
	`status` text NOT NULL,
	`position` integer,
	FOREIGN KEY (`owner`) REFERENCES `kick_channel`(`owner`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `song_message` ON `kick_song_request` (`owner`,`message_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `song_active_video` ON `kick_song_request` (`owner`,`video`) WHERE "kick_song_request"."status" in ('pending', 'queued');--> statement-breakpoint
CREATE INDEX `song_owner_lane` ON `kick_song_request` (`owner`,`status`,`position`,`created`);--> statement-breakpoint
CREATE INDEX `song_viewer_recent` ON `kick_song_request` (`owner`,`viewer`,`created`);--> statement-breakpoint
CREATE INDEX `song_expiry` ON `kick_song_request` (`updated`);--> statement-breakpoint
CREATE TABLE `kick_song_settings` (
	`owner` text PRIMARY KEY NOT NULL,
	`enabled` integer NOT NULL,
	`enabled_at` integer NOT NULL,
	FOREIGN KEY (`owner`) REFERENCES `kick_channel`(`owner`) ON UPDATE no action ON DELETE cascade
);
