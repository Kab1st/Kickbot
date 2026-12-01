CREATE TABLE `kick_chat_sender_state` (
	`owner` text PRIMARY KEY NOT NULL,
	`digest` text NOT NULL,
	`session_id` text NOT NULL,
	`verifier` text NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`owner`) REFERENCES `kick_channel`(`owner`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `kick_chat_sender` (
	`owner` text PRIMARY KEY NOT NULL,
	`kick_id` integer NOT NULL,
	`name` text NOT NULL,
	`access` text NOT NULL,
	`refresh` text NOT NULL,
	`expires` integer NOT NULL,
	`generation` text NOT NULL,
	FOREIGN KEY (`owner`) REFERENCES `kick_channel`(`owner`) ON UPDATE no action ON DELETE cascade
);
