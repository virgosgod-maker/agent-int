use git2::{Repository, Status, StatusOptions};
use serde::Serialize;

/// Git status information for a repository.
#[derive(Debug, Clone, Serialize)]
pub struct GitStatus {
    pub branch: String,
    pub ahead: usize,
    pub behind: usize,
    pub dirty_count: usize,
    pub staged_count: usize,
    pub has_changes: bool,
}

/// Get git status for a given path.
#[tauri::command]
pub fn git_status(path: String) -> Result<GitStatus, String> {
    let repo = Repository::discover(&path)
        .map_err(|e| format!("Not a git repository: {}", e))?;

    // Get current branch name.
    let head = repo.head()
        .map_err(|e| format!("Failed to get HEAD: {}", e))?;
    let branch = head.shorthand()
        .unwrap_or("detached")
        .to_string();

    // Get ahead/behind counts.
    let (ahead, behind) = if head.is_branch() {
        let head_name = head.name().unwrap_or("");
        match repo.branch_upstream_name(head_name) {
            Ok(upstream_name) => {
                let upstream_name_str = upstream_name.as_str().unwrap_or("");
                match repo.find_branch(upstream_name_str, git2::BranchType::Remote) {
                    Ok(upstream) => {
                        match (upstream.get().target(), head.target()) {
                            (Some(upstream_oid), Some(head_oid)) => {
                                repo.graph_ahead_behind(head_oid, upstream_oid)
                                    .unwrap_or((0, 0))
                            }
                            _ => (0, 0),
                        }
                    }
                    _ => (0, 0),
                }
            }
            _ => (0, 0),
        }
    } else {
        (0, 0)
    };

    // Get status counts.
    let mut status_opts = StatusOptions::new();
    status_opts.include_untracked(true);
    status_opts.recurse_untracked_dirs(true);

    let statuses = repo.statuses(Some(&mut status_opts))
        .map_err(|e| format!("Failed to get status: {}", e))?;

    let mut dirty_count = 0;
    let mut staged_count = 0;

    for entry in statuses.iter() {
        let s = entry.status();
        if s.intersects(Status::INDEX_NEW | Status::INDEX_MODIFIED | Status::INDEX_DELETED | Status::INDEX_RENAMED | Status::INDEX_TYPECHANGE) {
            staged_count += 1;
        }
        if s.intersects(Status::WT_NEW | Status::WT_MODIFIED | Status::WT_DELETED | Status::WT_RENAMED | Status::WT_TYPECHANGE) {
            dirty_count += 1;
        }
    }

    Ok(GitStatus {
        branch,
        ahead,
        behind,
        dirty_count,
        staged_count,
        has_changes: dirty_count > 0 || staged_count > 0,
    })
}

/// Get the current branch name for a path.
#[tauri::command]
pub fn git_branch(path: String) -> Result<String, String> {
    let repo = Repository::discover(&path)
        .map_err(|e| format!("Not a git repository: {}", e))?;

    let head = repo.head()
        .map_err(|e| format!("Failed to get HEAD: {}", e))?;

    Ok(head.shorthand().unwrap_or("detached").to_string())
}

/// Check if a path is inside a git repository.
#[tauri::command]
pub fn git_is_repo(path: String) -> bool {
    Repository::discover(&path).is_ok()
}
