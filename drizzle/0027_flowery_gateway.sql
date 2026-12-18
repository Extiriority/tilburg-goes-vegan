CREATE TABLE `__new_blog_media` (
	`post_id` text NOT NULL,
	`slot` text DEFAULT 'cover' NOT NULL,
	`media_id` text NOT NULL,
	PRIMARY KEY(`post_id`, `slot`),
	FOREIGN KEY (`post_id`) REFERENCES `blog_posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`media_id`) REFERENCES `media_assets`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_blog_media`("post_id", "slot", "media_id") SELECT "post_id", 'cover', "media_id" FROM `blog_media`;--> statement-breakpoint
DROP TABLE `blog_media`;--> statement-breakpoint
ALTER TABLE `__new_blog_media` RENAME TO `blog_media`;--> statement-breakpoint
CREATE UNIQUE INDEX `blog_media_media_id_unique` ON `blog_media` (`media_id`);--> statement-breakpoint
ALTER TABLE `blog_posts` ADD `blocks` text;
