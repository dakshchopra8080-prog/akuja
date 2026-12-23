CREATE TABLE `quiz_result` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`subject_slug` varchar(100) NOT NULL,
	`topic_id` varchar(100) NOT NULL,
	`score` int NOT NULL,
	`total` int NOT NULL,
	`answers` json NOT NULL,
	`completed_at` timestamp DEFAULT (now()),
	CONSTRAINT `quiz_result_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `quiz_result` ADD CONSTRAINT `quiz_result_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;
