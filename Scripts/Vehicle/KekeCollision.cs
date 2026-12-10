using System;
using UnityEngine;

/// <summary>
/// Crash when hitting objects tagged "Traffic" (or with TrafficMarker).
/// Requires collider on player; traffic needs Collider + tag Traffic.
/// </summary>
[RequireComponent(typeof(KekeController))]
public class KekeCollision : MonoBehaviour
{
    public KekeController keke;
    public KekeCondition condition;
    public MissionHooks missionHooks;
    public float cooldown = 1.8f;
    public float minSpeedToCrash = 2.5f;

    public event Action OnCrash;
    public event Action<string> OnToast;

    float _cd;

    void Reset() => keke = GetComponent<KekeController>();

    void Update() => _cd = Mathf.Max(0f, _cd - Time.deltaTime);

    void OnCollisionEnter(Collision c) => TryCrash(c.collider);
    void OnTriggerEnter(Collider c) => TryCrash(c);

    void TryCrash(Collider c)
    {
        if (_cd > 0f || c == null) return;
        bool traffic = c.CompareTag("Traffic") || c.GetComponentInParent<TrafficMarker>();
        if (!traffic) return;

        if (!keke) keke = GetComponent<KekeController>();
        float spd = keke ? keke.CurrentSpeed : 0f;
        if (spd < minSpeedToCrash)
        {
            _cd = 0.35f;
            return;
        }

        _cd = cooldown;
        keke.ApplyHit(0.4f);
        condition?.ApplyCrashDamage(spd);
        missionHooks?.NotifyCrash();
        OnCrash?.Invoke();
        OnToast?.Invoke("💥 Crash");
    }
}
