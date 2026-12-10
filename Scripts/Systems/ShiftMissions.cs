using System;
using System.Collections.Generic;
using UnityEngine;

/// <summary>
/// Simple shift goals: drop N passengers, no major crash, earn cash.
/// Hook from ShiftPassengerHold / collision later.
/// </summary>
public class ShiftMissions : MonoBehaviour
{
    [Serializable]
    public class Goal
    {
        public string id;
        public string label;
        public int target = 1;
        public int progress;
        public bool done;
    }

    public List<Goal> goals = new List<Goal>();
    public event Action OnGoalsChanged;
    public event Action OnAllComplete;
    public event Action<string> OnToast;

    void Start()
    {
        if (goals.Count == 0) BuildDefault();
    }

    public void BuildDefault()
    {
        goals.Clear();
        goals.Add(new Goal { id = "drops", label = "Drop 3 passengers", target = 3 });
        goals.Add(new Goal { id = "nocrash", label = "No major crash this shift", target = 1, progress = 1 });
        goals.Add(new Goal { id = "earn", label = "Earn ₦1000 fares", target = 1000 });
        OnGoalsChanged?.Invoke();
    }

    public void ReportDrop(int fare)
    {
        AddProgress("drops", 1);
        AddProgress("earn", fare);
    }

    public void ReportCrash()
    {
        var g = Find("nocrash");
        if (g == null || g.done) return;
        g.progress = 0;
        g.done = false;
        g.label = "Crash recorded — goal failed";
        OnGoalsChanged?.Invoke();
        OnToast?.Invoke("Mission failed: no-crash");
    }

    void AddProgress(string id, int amount)
    {
        var g = Find(id);
        if (g == null || g.done) return;
        g.progress = Mathf.Min(g.target, g.progress + amount);
        if (g.progress >= g.target)
        {
            g.done = true;
            OnToast?.Invoke("✓ " + g.label);
        }
        OnGoalsChanged?.Invoke();
        if (goals.TrueForAll(x => x.done))
            OnAllComplete?.Invoke();
    }

    Goal Find(string id)
    {
        for (int i = 0; i < goals.Count; i++)
            if (goals[i].id == id) return goals[i];
        return null;
    }
}
