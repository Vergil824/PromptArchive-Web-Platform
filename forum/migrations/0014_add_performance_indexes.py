# Generated manually for performance optimization
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('forum', '0013_alter_email_account'),
    ]

    operations = [
        # Add indexes to improve query performance
        migrations.AddIndex(
            model_name='post',
            index=models.Index(fields=['-created_at'], name='post_created_at_idx'),
        ),
        migrations.AddIndex(
            model_name='post',
            index=models.Index(fields=['creator', '-created_at'], name='post_creator_created_idx'),
        ),
        migrations.AddIndex(
            model_name='vote',
            index=models.Index(fields=['post', 'user'], name='vote_post_user_idx'),
        ),
        migrations.AddIndex(
            model_name='vote',
            index=models.Index(fields=['post', 'value'], name='vote_post_value_idx'),
        ),
        migrations.AddIndex(
            model_name='comment',
            index=models.Index(fields=['post', 'created_at'], name='comment_post_created_idx'),
        ),
        # Add index on Post.title for search
        migrations.AddIndex(
            model_name='post',
            index=models.Index(fields=['title'], name='post_title_idx'),
        ),
        # Add index on Post.verified for filtering
        migrations.AddIndex(
            model_name='post',
            index=models.Index(fields=['verified', '-created_at'], name='post_verified_created_idx'),
        ),
    ]

