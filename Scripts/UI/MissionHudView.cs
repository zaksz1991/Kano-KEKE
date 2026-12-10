using UnityEngine;
using UnityEngine.UI;
using TMPro;

public class MissionHudView : MonoBehaviour
{
    public ShiftMissions missions;
    public Text legacyText;
    public TMP_Text tmpText;

    void OnEnable()
    {
        if (!missions) missions = FindFirstObjectByType<ShiftMissions>();
        if (missions != null) missions.OnGoalsChanged += Redraw;
        Redraw();
    }

    void OnDisable()
    {
        if (missions != null) missions.OnGoalsChanged -= Redraw;
    }

    void Redraw()
    {
        if (missions == null) return;
        var sb = new System.Text.StringBuilder();
        foreach (var g in missions.goals)
        {
            sb.Append(g.done ? "✓ " : "○ ");
            sb.Append(g.label);
            if (!g.done && g.target > 1)
                sb.Append(" (").Append(g.progress).Append('/').Append(g.target).Append(')');
            sb.Append('\n');
        }
        string s = sb.ToString().TrimEnd();
        if (legacyText) legacyText.text = s;
        if (tmpText) tmpText.text = s;
    }
}
