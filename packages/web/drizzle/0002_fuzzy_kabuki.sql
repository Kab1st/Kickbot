CREATE TABLE `kick_community` (
	`owner` text PRIMARY KEY NOT NULL,
	`enabled_at` integer,
	FOREIGN KEY (`owner`) REFERENCES `kick_channel`(`owner`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `kick_community_score` (
	`owner` text NOT NULL,
	`viewer` integer NOT NULL,
	`name` text NOT NULL,
	`messages` integer NOT NULL,
	`points` integer NOT NULL,
	`last_point` integer NOT NULL,
	PRIMARY KEY(`owner`, `viewer`),
	FOREIGN KEY (`owner`) REFERENCES `kick_community`(`owner`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `community_scores_order` ON `kick_community_score` (`owner`,`points`,`messages`,`viewer`);--> statement-breakpoint
CREATE TABLE `kick_giveaway_entry` (
	`giveaway` text NOT NULL,
	`viewer` integer NOT NULL,
	`name` text NOT NULL,
	PRIMARY KEY(`giveaway`, `viewer`),
	FOREIGN KEY (`giveaway`) REFERENCES `kick_giveaway`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `kick_giveaway` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`title` text NOT NULL,
	`started_at` integer NOT NULL,
	`closed_at` integer,
	`winner` text,
	FOREIGN KEY (`owner`) REFERENCES `kick_community`(`owner`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `giveaway_owner_recent` ON `kick_giveaway` (`owner`,`started_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `one_open_giveaway` ON `kick_giveaway` (`owner`) WHERE "kick_giveaway"."closed_at" is null;