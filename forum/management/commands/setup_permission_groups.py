from django.core.management.base import BaseCommand
from django.contrib.auth.models import Group, Permission
from django.contrib.contenttypes.models import ContentType
from forum.models import Account, Post, Comment, Vote


class Command(BaseCommand):
    help = 'Set up permission groups for the forum application'

    def handle(self, *args, **options):
        self.stdout.write('Setting up permission groups...')
        
        # Create Groups
        regular_users_group, rug_created = Group.objects.get_or_create(name='Regular Users')
        admin_group, ag_created = Group.objects.get_or_create(name='Administrators')
        
        if rug_created:
            self.stdout.write(f'[+] Created group: {regular_users_group.name}')
        else:
            self.stdout.write(f'[!] Group already exists: {regular_users_group.name}')
            
        if ag_created:
            self.stdout.write(f'[+] Created group: {admin_group.name}')
        else:
            self.stdout.write(f'[!] Group already exists: {admin_group.name}')

        # Get all permissions (they should exist from model Meta definitions)
        try:
            # Post permissions
            mk_post = Permission.objects.get(codename='mk_post')
            rm_post_self = Permission.objects.get(codename='rm_post_self')
            rm_post_other = Permission.objects.get(codename='rm_post_other')
            
            # Comment permissions
            mk_comment_self = Permission.objects.get(codename='mk_comment_self')
            mk_comment_other = Permission.objects.get(codename='mk_comment_other')
            rm_comment_self_auth = Permission.objects.get(codename='rm_comment_self_auth')
            rm_comment_other_auth = Permission.objects.get(codename='rm_comment_other_auth')
            mk_comment_edit_self = Permission.objects.get(codename='mk_comment_edit_self')
            mk_comment_edit_other = Permission.objects.get(codename='mk_comment_edit_other')

            # Vote permissions
            mk_like_other = Permission.objects.get(codename='mk_like_other')
            mk_dislike_other = Permission.objects.get(codename='mk_dislike_other')
            
            # Regular Users permissions (what normal users can do)
            regular_permissions = [
                mk_post,               # Can create posts
                rm_post_self,          # Can delete own posts
                mk_comment_self,       # Can comment on own posts
                mk_comment_other,      # Can comment on others' posts
                rm_comment_self_auth,  # Can delete own comments
                mk_comment_edit_self,  # Can edit own comments
                mk_like_other,         # Can like others' posts (NOT own posts)
                mk_dislike_other,      # Can dislike others' posts (NOT own posts)
            ]

            # Admin permissions (everything)
            admin_permissions = [
                mk_post,
                rm_post_self,
                rm_post_other,         # Can delete any post
                mk_comment_self,
                mk_comment_other,
                rm_comment_self_auth,
                rm_comment_other_auth, # Can delete any comment
                mk_comment_edit_self,  # Can edit own comments
                mk_comment_edit_other, # Can edit any comment
                mk_like_other,
                mk_dislike_other,
            ]
            
            # Assign permissions to groups
            regular_users_group.permissions.clear()
            regular_users_group.permissions.set(regular_permissions)
            
            admin_group.permissions.clear() 
            admin_group.permissions.set(admin_permissions)
            
            self.stdout.write(f'[+] Assigned {len(regular_permissions)} permissions to Regular Users')
            self.stdout.write(f'[+] Assigned {len(admin_permissions)} permissions to Administrators')
            
            # Assign all existing users to Regular Users group (unless they're already admin)
            regular_users_assigned = 0
            for user in Account.objects.all():
                if not user.is_admin and not user.groups.filter(name='Regular Users').exists():
                    user.groups.add(regular_users_group)
                    regular_users_assigned += 1
                elif user.is_admin and not user.groups.filter(name='Administrators').exists():
                    user.groups.add(admin_group)
                    
            self.stdout.write(f'[+] Assigned {regular_users_assigned} existing users to Regular Users group')
            
            # Count admin users
            admin_users = Account.objects.filter(is_admin=True).count()
            self.stdout.write(f'[+] {admin_users} admin users in Administrators group')
            
            self.stdout.write(self.style.SUCCESS('Permission groups setup completed!'))
            
        except Permission.DoesNotExist as e:
            self.stdout.write(
                self.style.ERROR(f'Permission not found: {e}. Make sure you have run migrations first.')
            )
        except Exception as e:
            self.stdout.write(
                self.style.ERROR(f'Error setting up groups: {e}')
            )
