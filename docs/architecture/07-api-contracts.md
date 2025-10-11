## 7) API Contracts
### /post
Handles everything to do with showing a specific, single post
#### /post/<post_id>
post_id is the id field of the Post entity (FR-2.2.4, FR-2.6.1)

| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
| GET | retrieves the post content associated with the given post_id. <br> <br> Comments attached to this page are also delivered in the returned payload; May need pagination using AJAX | 201: Given when the post is successfully liked <br> <br> 404: Given when the given post ID is invalid/doesn’t exist |
| DELETE | removes the post associated with the given post_id. <br> (@login_required) | 205: Given when the post is successfully deleted. <br> <br> 401: Given when the session is not logged in nor has the authorization to delete this post |


#### /post/<post_id>/edit
Endpoint to handle editing posts (FR-2.2.3)

| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
POST | retrieves the post content associated with the given post_id <br> <br> Comments attached to this page are also delivered in the returned payload; May need pagination using AJAX | 201: Given when the post is successfully liked <br> <br> 404: Given when the given post ID is invalid/doesn’t exist
DELETE | Removes the given account’s dislike to the given post. <br> An account can only un-like one dislike provided they have previously liked it (@login_required) | 201: Given when the post is successfully un-liked <br> <br> 401: Given when the session is not logged in nor has the authorization to un-like this post

#### /post/{post_id}/vote/like
Handles likes for the given post (FR-2.4.1)
| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
| POST | Adds the given account’s like to the given post. <br> An account can only add one like to each post (@login_required) | 201: Given when the post is successfully liked <br> <br> 401: Given when the session is not logged in nor has the authorization to like this post
DELETE | Removes the given account’s dislike to the given post. An account can only un-like one dislike provided they have previously liked it (@login_required)| 201: Given when the post is successfully un-liked<br><br>401: Given when the session is not logged in nor has the authorization to un-like this post

#### /post/<post_id>/vote/dislike
Handles dislikes for the given post (FR-2.4.1)
| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
| POST | Adds the given account’s dislike to the given post. <br>An account can only add one dislike to each post (@login_required) | 201: Given when the post is successfully disliked<br><br>401: Given when the session is not logged in nor has the authorization to dislike this post
DELETE|Removes the given account’s dislike to the given post.<br>An account can only un-dislike one dislike provided they have previously disliked it (@login_required)| 201: Given when the post is successfully un-disliked<br><br>401: Given when the session is not logged in nor has the authorization to un-dislike this post

#### /post/<post_id>/comments
Handles creating comments under the given post. Comments are shown via AJAX so this just serves as an endpoint to create comments

| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
POST | Creates a comment under the given post using a provided form (@login_required) (FR-2.3.1) | 201: Given when the comment is successfully created<br><br>400: Given when the comment form has invalid data in it (missing or otherwise)<br><br>401: Given when the session is not logged in nor does it have authorization to create a comment

#### /post/<post_id>/comments/<comment_id>
References a specific comment for precise manipulation
| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
| POST|Edits the given comment using the form provided when prompted. (@login_required) (FR-2.3.2)| 201: Given when the post is successfully created<br><br>400: Given when the post form has invalid data in it (missing or otherwise)<br><br>401: Given when the session is not logged in nor does it have authorization to edit this comment
DELETE|Removes the given comment. Can only be used if an authenticated user has permission to delete the given comment (@login_required) (FR-2.3.2, FR-2.6.1)|205: When the comment is successfully deleted. Resets the presentation of the page when the client receives this request<br><br>401: Given when the session is not logged in nor does it have authorization to delete this comment

#### /post/create
Endpoint to handle creating a new post. Displays a form to specify the contents of the post

| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
| POST | Upload the contents of the form to the backend (@login_required)<br><br>User is provided using the session_id contained in the user’s cookie; no session that hasn’t been logged in can successfully post the contents of the form<br><br>The form contains the title (required), body; every other field (votes, creator, etc.) are filled in automatically by the system|201: Given when the post is successfully created<br><br>400: Given when the post form has invalid data in it (missing or otherwise)<br><br>401: Given when the session is not logged in nor does it have authorization to create posts

### /profile
#### /profile/<account_id>
Identifies a specific user’s account. Most of these operations are locked to a User that a session is associated with

| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
GET|Retrieves the user’s information. Can be used by any session|200: If the account ID is valid and exists in data<br><br>400: If the account ID is invalid<br><br>404: If the account ID does not exist in the data
POST|Updates the given account with the form’s information. Can only be accepted if the session is logged in and has privileges to modify this profile. (@login_requred)|205: When the account is successfully updated. 205 also requests the client reset its view on receiving<br><br>401: If the user is not logged in nor has permission to modify this account
DELETE|Removes the given account from the system. Can only be used if the account associated with this session has permission to do so. (@login_required)|200: When the account is successfully deleted. Will log out the session.<br><br>401: If the user is not logged in nor has permission to delete this account


#### /profile/create
Handles creating new accounts. 
| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
POST| Registers a new account. Page that invokes this route uses a form with the required info:<br> - Username <br> - Password (Transmitted as plaintext)<br> - Email|201: If the username is valid, email is available (or security questions are provided) <br><br>400: If any data is missing in the form or the username is invalid<br><br>503: If the email validation API is unavailable


### /auth

#### /auth/login

| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
POST| Authenticates a user with provided credentials (username/email and password) and returns JWT access and refresh tokens.| 200: If authentication is successful, returns access and refresh tokens.<br><br>400: If authentication fails due to invalid credentials (e.g., incorrect username/password) or missing required data.





**Create Post (request)**
```json
{
  "title": "Compare GPT-4o vs Claude 3 for summarization",
  "prompt_text": "Summarize the article...",
  "tags": ["model:claude-3", "model:gpt-4o", "domain:education"],
  "contents": [
    {"type":"text", "text_body":"...", "model_name":"gpt-4o","model_version":"2025-05-01","tokens_used":1321,"cost":0.0071,"latency_ms":2300},
    {"type":"image", "image_key":"uploads/abc.png","model_name":"claude-3","model_version":"opus-2025-04","tokens_used":987,"cost":0.0062,"latency_ms":1900}
  ]
}
```
**Create Post (response)**
```json
{ "id": 42, "verified": false, "created_at": "2025-09-20T12:00:00Z" }
```

**Search**
`GET /api/search?q=claude summarization&tag=model:gpt-4o&sort=votes`

**Verify Post (admin)**
`POST /api/moderation/posts/{id}/verify` → `{ verified: true }`


