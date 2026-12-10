using UnityEngine;
using UnityEngine.SceneManagement;

public class PauseMenu : MonoBehaviour
{
    public GameObject panel;
    public ShiftSession session;
    public KeyCode pauseKey = KeyCode.Escape;
    bool _paused;

    void Update()
    {
        if (Input.GetKeyDown(pauseKey)) Toggle();
    }

    public void Toggle()
    {
        _paused = !_paused;
        Time.timeScale = _paused ? 0f : 1f;
        if (panel) panel.SetActive(_paused);
        if (_paused) session?.Persist();
    }

    public void Resume()
    {
        _paused = false;
        Time.timeScale = 1f;
        if (panel) panel.SetActive(false);
    }

    public void EndShift()
    {
        Time.timeScale = 1f;
        session?.EndShiftAndSave();
        // Load menu scene if you have one named MainMenu
        if (Application.CanStreamedLevelBeLoaded("MainMenu"))
            SceneManager.LoadScene("MainMenu");
        else
            Resume();
    }
}
