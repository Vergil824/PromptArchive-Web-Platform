# '''
#     Handles user permissions by defining the set of permissions and the groups that
#     have access to them.
    
#     Permissions are checked using the format
#     user.has_perm("<app name>.<permission name>")
#     so for instance, mk_like_self would be
#     user.has_perm("forum.mk_like_self")
# '''

# from forum.models import *
# from django.contrib.auth.models import Permission
# from django.contrib.contenttypes.models import ContentType

def can_perform(can_self:bool, can_other:bool, is_author:bool) -> bool:
    '''
        Helper function to compact the checks needed to determine if
        a user can perform an action by checking if the user owns the object being
        acted on and their respective permissions.
        
        For instance, on removing a post:
        
        can_perform( <br>
            user.has_perm("forum.rm_post_self"),
            user.has_perm("forum.rm_post_other"), 
            user.user_id == post.creator 
        )
    '''
    return (can_self and is_author) or (can_other and not is_author)

# def create_permission_for(model, **kwargs):
#     '''
#         Helper function to perform the creation and registry of permissions quickly
#     '''
    
#     assert kwargs.get("internalname", None) != None
#     assert kwargs.get("displayname", None) != None
    
#     Permission.objects.get_or_create(
#         codename = kwargs["internalname"],
#         name = kwargs["displayname"],
#         content_type = ContentType.objects.get_for_model(model),
#     )
    
# '''
#     mk_like_self is for whether or not a user can like posts where they are the original creator.
#     Permission to create upvotes implies the ability to revoke that upvote
# '''
# create_permission_for(
#     Vote,
#     internalname = "mk_like_self",
#     displayname = "Add upvotes to own posts"
# )

# '''
#     mk_like_other is for whether or not a user can like posts where they are NOT the original creator
#     Permission to create upvotes implies the ability to revoke that upvote
# '''
# create_permission_for(
#     Vote,
#     internalname = "mk_like_other",
#     displayname = "Add upvotes to other posts"
# )

# '''
#     mk_dislike_self is for whether or not a user can like posts where they are the original creator
#     Permission to create downvotes implies the ability to revoke that downvotes
# '''
# create_permission_for(
#     Vote,
#     internalname = "mk_dislike_self",
#     displayname = "Add downvotes to own posts"
# )

# '''
#     mk_dislike_other is for whether or not a user can like posts where they are NOT the original creator
#     Permission to create downvotes implies the ability to revoke that downvotes
# '''
# create_permission_for(
#     Vote,
#     internalname = "mk_dislike_other",
#     displayname = "Add downvotes to other posts"
# )

# '''
#     mk_comment_self determines if a given user can create comments for posts that have
#     the creator be the user creating the post. ie if Post.creator == requester.user
# '''
# create_permission_for(
#     Comment,
#     internalname = "mk_comment_self",
#     displayname = "Create comments on self-created posts"
# )

# '''
#     mk_comment_other determines if a given user can create comments for posts that have
#     the creator be not the user creating the post. ie if Post.creator != requester.user
# '''
# create_permission_for(
#     Comment,
#     internalname = "mk_comment_other",
#     displayname = "Create comments on other users' posts"
# )

# '''
#     rm_comment_self_auth determines if a user can delete comments that they are the author of
#     ie if Comment.creator == requester.user
# '''
# create_permission_for(
#     Comment,
#     internalname = "rm_comment_self_auth",
#     displayname = "Remove comments authored by self"
# )

# '''
#     rm_comment_other_auth determines if a user can delete comments that they are NOT the author of
#     ie if Comment.creator != requester.user
# '''
# create_permission_for(
#     Comment,
#     internalname = "rm_comment_other_auth",
#     displayname = "Remove comments authored by others"
# )

# # Note that we may want to add permissions for removing any comment on a post authored by the user. ie a user can self-moderate comments
# # on their own posts

# '''
#     mk_post is the ability of a user to create a post
# '''
# create_permission_for(
#     Post,
#     internalname = "mk_post",
#     displayname = "Create posts"
# )

# '''
#     rm_post_self determines if a user can delete a post they are the author of
#     ie if Post.creator == requester.user
# '''
# create_permission_for(
#     Post,
#     internalname = "rm_post_self",
#     displayname = "Remove self-created posts"
# )

# '''
#     rm_post_other determines if a user can delete a post they are not the author of
#     ie if Post.creator != requester.user
# '''
# create_permission_for(
#     Post,
#     internalname = "rm_post_other",
#     displayname = "Remove others' posts"
# )