from django.core.management.base import BaseCommand
from django.contrib.auth.models import Permission
from forum.models import Account


class Command(BaseCommand):
    help = 'Grant basic permissions to all existing users'

    def handle(self, *args, **options):
        try:
            # Get required permissions
            permissions_to_grant = [
                'mk_comment_self',
                'mk_comment_other', 
                'mk_like_other',
                'mk_dislike_other',
                'mk_post',
                'rm_post_self',
                'rm_comment_self_auth'
            ]
            
            permission_objects = []
            for codename in permissions_to_grant:
                try:
                    perm = Permission.objects.get(codename=codename)
                    permission_objects.append(perm)
                except Permission.DoesNotExist:
                    self.stdout.write(
                        self.style.WARNING(f'Permission {codename} not found - skipping')
                    )
            
            # Grant permissions to all users
            users_updated = 0
            for user in Account.objects.all():
                user.user_permissions.add(*permission_objects)
                users_updated += 1
            
            self.stdout.write(
                self.style.SUCCESS(
                    f'Successfully granted {len(permission_objects)} permissions to {users_updated} users'
                )
            )
            
        except Exception as e:
            self.stdout.write(
                self.style.ERROR(f'Error granting permissions: {str(e)}')
            )
