using UnityEngine;

/// <summary>
/// Engine pitch by speed + one-shot horn. Assign AudioClips from your mp3 imports.
/// </summary>
[RequireComponent(typeof(AudioSource))]
public class KekeAudio : MonoBehaviour
{
    public KekeController keke;
    public AudioSource source;
    public AudioClip engineLoop;
    public AudioClip hornClip;
    public float minPitch = 0.7f;
    public float maxPitch = 1.35f;
    public float maxVolume = 0.35f;

    void Reset()
    {
        source = GetComponent<AudioSource>();
        keke = GetComponent<KekeController>();
    }

    void Start()
    {
        if (!source) source = GetComponent<AudioSource>();
        if (!keke) keke = GetComponent<KekeController>();
        if (source && engineLoop)
        {
            source.clip = engineLoop;
            source.loop = true;
            source.playOnAwake = false;
            source.spatialBlend = 0f;
            source.Play();
        }
    }

    void Update()
    {
        if (!source || !keke) return;
        float t = Mathf.Clamp01(keke.CurrentSpeed / Mathf.Max(1f, keke.maxSpeed));
        source.pitch = Mathf.Lerp(minPitch, maxPitch, t);
        source.volume = Mathf.Lerp(0.08f, maxVolume, t);
    }

    public void PlayHorn()
    {
        if (!source || !hornClip) return;
        source.PlayOneShot(hornClip, 1f);
    }
}
